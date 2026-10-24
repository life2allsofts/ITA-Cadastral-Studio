/**
 * MapForge Cadastral Plan DXF / DWG Export Generator (v3.2.9)
 * Generates standard AutoCAD ASCII DXF (AC1009 / R12-2000) and native AutoCAD
 * binary DWG (AC1032 / 2018-2026) representing the complete Cadastral Plan Sheet layout:
 *   - Master Sheet Border & Margin Neatlines (A4 to A0)
 *   - Header Section (Title, Client, Locality, District, Region, Scale, Area)
 *   - Cadastral Map Plot (Boundary Polygon in EPSG:2136 survey feet, Beacons, Bearings, Distances)
 *   - Dedicated ROADS Layer (Closed boundary polylines, parallel offset lines, centerlines, text labels)
 *   - Vector North Arrow
 *   - Coordinate Schedule Data Table (Vector grid lines, headers, rows)
 *   - 3-Column Statutory Surveyor Certification Footer (56% / 18% / 26% default division with non-overlapping text wrapping)
 *   - Conditional Grid Lines & Coordinate Values (with E and N suffixes)
 *   - Remote Control Points & Tie Lines (OPTIONAL / EXCLUDED by default)
 */

import {
  CadastralPlanConfig,
  BeaconEntry,
  CadastralBoundaryScheduleRow,
  calculateBearingAndDistance,
  getGridLinesForPaperSize,
  getMapBoxDimensionsForPaper,
  getPaperDimensions,
  computeCadastralCanvasLayout,
  computeAllRoadGeometries,
  DEFAULT_LAYOUT_LENGTH_FT,
  DEFAULT_LAYOUT_WIDTH_FT,
  DEFAULT_GRID_TEXT_HEIGHT,
  DEFAULT_CORNER_TEXT_HEIGHT,
  isControlStationName,
  formatBearingCustom,
  formatDistanceCustom,
} from './cadastralPlan';

import {
  CadDocument,
  DwgWriter,
  ACadVersion,
  Line as AcadLine,
  Circle as AcadCircle,
  TextEntity as AcadText,
  Layer as AcadLayer,
  Color as AcadColor,
  XYZ,
  XY,
  TextHorizontalAlignment,
  TextVerticalAlignmentType,
} from '@node-projects/acad-ts';

export interface CadastralAreaStats {
  acres: number;
  hectares: number;
  sqFt: number;
  sqMeters: number;
}

export type CadTablePlacement = 'top' | 'bottom' | 'top_right' | 'top_left' | 'bottom_right' | 'bottom_left' | 'custom';
export type CadNorthArrowPlacement = 'left' | 'top_right' | 'top_left' | 'bottom_right' | 'bottom_left' | 'custom';

export interface CadastralDxfExportOptions {
  includeLayoutBorder?: boolean;      // Master Sheet Border & Margin Neatlines (SHEET_BORDER)
  includeHeader?: boolean;            // Title Block, Client, Scale, Locality/District/Region (HEADER_TITLE)
  includeParcelBoundary?: boolean;    // Boundary polygon & centroid area text (PARCEL_BOUNDARY, PARCEL_AREA)
  includeBeacons?: boolean;           // Corner Beacons & Beacon ID Labels (BEACONS, BEACON_LABELS)
  includeBearingsDistances?: boolean; // Bearing & Distance annotations on boundary (BEARINGS_DISTANCES) - FALSE by default; all bearings & distances are documented in the PLAN DATA Table per Lands Commission standard
  includeDataTable?: boolean;         // Coordinate schedule table (SCHEDULE_TABLE)
  includeNorthArrow?: boolean;        // Vector North Arrow (NORTH_ARROW)
  includeFooter?: boolean;            // Statutory Surveyor Certification Footer (CERTIFICATE_FOOTER)
  includeRoads?: boolean;             // Road corridors, offset lines, centerlines, and text (ROADS)
  includeGridLines?: boolean;         // Ghana Grid net lines & crosshairs (GRID_LINES)
  includeGridLabels?: boolean;        // Grid coordinate values on margins (GRID_LABELS)
  includeControlPoints?: boolean;     // Control points, reference stations & tie lines (TIE_LINES) - FALSE BY DEFAULT!
  includeDiagramOfSurvey?: boolean;   // Diagram of Survey radiation rays & closure lines (DIAGRAM_OF_SURVEY)
  format?: 'dxf' | 'dwg';
  tablePlacement?: CadTablePlacement;           // Placement of coordinate table (default: 'top')
  northArrowPlacement?: CadNorthArrowPlacement; // Placement of vector north arrow (default: 'top_right')
}

interface DxfEntity {
  type: string;
  layer: string;
  lines: string[];
}

export type StructuredEntity =
  | { kind: 'line'; layer: string; x1: number; y1: number; x2: number; y2: number; linetype: string }
  | { kind: 'circle'; layer: string; cx: number; cy: number; radius: number }
  | {
      kind: 'text';
      layer: string;
      x: number;
      y: number;
      text: string;
      height: number;
      halign: 'left' | 'center' | 'right';
      valign: 'baseline' | 'bottom' | 'middle' | 'top';
      rotationDeg: number;
    };

export const CAD_EXPORT_LAYERS = [
  { name: '0', color: 7, linetype: 'CONTINUOUS' },
  { name: 'SHEET_BORDER', color: 7, linetype: 'CONTINUOUS' }, // White border
  { name: 'HEADER_TITLE', color: 7, linetype: 'CONTINUOUS' }, // White title and details (v3.2.5: updated from yellow to white)
  { name: 'PARCEL_BOUNDARY', color: 1, linetype: 'CONTINUOUS' }, // Red cadastral boundary
  { name: 'ROADS', color: 30, linetype: 'DASHED' }, // Orange road reservations (AutoCAD Color 30)
  { name: 'BEACONS', color: 3, linetype: 'CONTINUOUS' }, // Green beacon circles
  { name: 'BEACON_LABELS', color: 7, linetype: 'CONTINUOUS' }, // White beacon names
  { name: 'BEARINGS_DISTANCES', color: 4, linetype: 'CONTINUOUS' }, // Cyan bearing/distance
  { name: 'TIE_LINES', color: 6, linetype: 'DASHED' }, // Magenta dashed tie line
  { name: 'NORTH_ARROW', color: 5, linetype: 'CONTINUOUS' }, // Blue orientation
  { name: 'SCHEDULE_TABLE', color: 7, linetype: 'CONTINUOUS' }, // White schedule table
  { name: 'CERTIFICATE_FOOTER', color: 7, linetype: 'CONTINUOUS' }, // White surveyor footer (v3.2.5: updated from yellow to white)
  { name: 'GRID_NEATLINE', color: 8, linetype: 'CONTINUOUS' }, // Grey inner neatline
  { name: 'GRID_LINES', color: 8, linetype: 'CONTINUOUS' }, // Grey grid lines
  { name: 'GRID_LABELS', color: 7, linetype: 'CONTINUOUS' }, // White coordinate numbers
  { name: 'PARCEL_AREA', color: 5, linetype: 'CONTINUOUS' }, // Blue area text
  { name: 'DIAGRAM_OF_SURVEY', color: 2, linetype: 'CONTINUOUS' }, // Yellow Diagram of Survey
];

export class DxfBuilder {
  private entities: DxfEntity[] = [];
  public structured: StructuredEntity[] = [];
  private minX: number = Infinity;
  private minY: number = Infinity;
  private maxX: number = -Infinity;
  private maxY: number = -Infinity;

  private recordCoord(x: number, y: number) {
    if (typeof x !== 'number' || typeof y !== 'number' || isNaN(x) || isNaN(y)) return;
    if (x < this.minX) this.minX = x;
    if (x > this.maxX) this.maxX = x;
    if (y < this.minY) this.minY = y;
    if (y > this.maxY) this.maxY = y;
  }

  addLine(
    layer: string,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    linetype: string = 'CONTINUOUS'
  ) {
    this.recordCoord(x1, y1);
    this.recordCoord(x2, y2);
    const lines = [
      '0', 'LINE',
      '8', layer,
      '10', x1.toFixed(3),
      '20', y1.toFixed(3),
      '30', '0.000',
      '11', x2.toFixed(3),
      '21', y2.toFixed(3),
      '31', '0.000',
    ];
    if (linetype !== 'CONTINUOUS') {
      lines.push('6', linetype);
    }
    this.entities.push({ type: 'LINE', layer, lines });
    this.structured.push({ kind: 'line', layer, x1, y1, x2, y2, linetype });
  }

  addRect(
    layer: string,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    linetype: string = 'CONTINUOUS'
  ) {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);

    this.recordCoord(minX, minY);
    this.recordCoord(maxX, maxY);

    this.addLine(layer, minX, minY, maxX, minY, linetype);
    this.addLine(layer, maxX, minY, maxX, maxY, linetype);
    this.addLine(layer, maxX, maxY, minX, maxY, linetype);
    this.addLine(layer, minX, maxY, minX, minY, linetype);
  }

  addCircle(layer: string, cx: number, cy: number, radius: number) {
    this.recordCoord(cx - radius, cy - radius);
    this.recordCoord(cx + radius, cy + radius);

    const lines = [
      '0', 'CIRCLE',
      '8', layer,
      '10', cx.toFixed(3),
      '20', cy.toFixed(3),
      '30', '0.000',
      '40', radius.toFixed(3),
    ];
    this.entities.push({ type: 'CIRCLE', layer, lines });
    this.structured.push({ kind: 'circle', layer, cx, cy, radius });
  }

  addText(
    layer: string,
    x: number,
    y: number,
    text: string,
    height: number,
    halign: 'left' | 'center' | 'right' = 'left',
    valign: 'baseline' | 'bottom' | 'middle' | 'top' = 'baseline',
    rotationDeg: number = 0
  ) {
    if (!text || text.trim() === '') return;

    this.recordCoord(x, y);

    let hCode = 0;
    if (halign === 'center') hCode = 1;
    if (halign === 'right') hCode = 2;

    let vCode = 0;
    if (valign === 'bottom') vCode = 1;
    if (valign === 'middle') vCode = 2;
    if (valign === 'top') vCode = 3;

    // In DXF format, convert degree symbol ° to AutoCAD's standard %%d control code.
    // In ASCII DXF, UTF-8 '°' (bytes 0xC2 0xB0) is interpreted by AutoCAD as 'Â°'.
    // %%d is AutoCAD's universal degree character code and renders cleanly as ° in all CAD viewers.
    const dxfText = text
      .replace(/Â°/g, '%%d')
      .replace(/°/g, '%%d');

    const lines = [
      '0', 'TEXT',
      '8', layer,
      '10', x.toFixed(3),
      '20', y.toFixed(3),
      '30', '0.000',
      '40', Math.max(0.2, height).toFixed(3),
      '1', dxfText,
    ];

    if (rotationDeg !== 0) {
      let r = rotationDeg % 360;
      if (r < 0) r += 360;
      lines.push('50', r.toFixed(2));
    }

    if (hCode !== 0 || vCode !== 0) {
      lines.push('72', hCode.toString());
      lines.push('11', x.toFixed(3), '21', y.toFixed(3), '31', '0.000');
      lines.push('73', vCode.toString());
    }

    this.entities.push({ type: 'TEXT', layer, lines });
    const dwgText = text.replace(/Â°/g, '°');
    this.structured.push({ kind: 'text', layer, x, y, text: dwgText, height, halign, valign, rotationDeg });
  }

  addPolyline(layer: string, points: [number, number][], closed: boolean = true) {
    if (points.length < 2) return;
    for (let i = 0; i < points.length - 1; i++) {
      this.addLine(layer, points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
    }
    if (closed && points.length >= 3) {
      this.addLine(
        layer,
        points[points.length - 1][0],
        points[points.length - 1][1],
        points[0][0],
        points[0][1]
      );
    }
  }

  toDxfString(fallbackExtMin?: [number, number], fallbackExtMax?: [number, number]): string {
    const lines: string[] = [];

    const extMinX = Number.isFinite(this.minX) ? this.minX - 20 : (fallbackExtMin ? fallbackExtMin[0] : 0);
    const extMinY = Number.isFinite(this.minY) ? this.minY - 20 : (fallbackExtMin ? fallbackExtMin[1] : 0);
    const extMaxX = Number.isFinite(this.maxX) ? this.maxX + 20 : (fallbackExtMax ? fallbackExtMax[0] : 1000);
    const extMaxY = Number.isFinite(this.maxY) ? this.maxY + 20 : (fallbackExtMax ? fallbackExtMax[1] : 1000);

    const centerX = (extMinX + extMaxX) / 2;
    const centerY = (extMinY + extMaxY) / 2;
    const spanX = Math.max(10, extMaxX - extMinX);
    const spanY = Math.max(10, extMaxY - extMinY);
    const viewHeight = spanY * 1.15;
    const aspectRatio = spanX / (spanY || 1);

    // 1. HEADER SECTION
    lines.push('0', 'SECTION', '2', 'HEADER');
    lines.push('9', '$ACADVER', '1', 'AC1009'); // AutoCAD R12 / 2000 AC1009 universal
    lines.push('9', '$DWGCODEPAGE', '3', 'ANSI_1252'); // Standard Windows ANSI codepage
    lines.push('9', '$INSUNITS', '70', '2'); // 2 = US Survey Feet
    lines.push('9', '$MEASUREMENT', '70', '0'); // English (Imperial / Survey Feet)
    lines.push(
      '9', '$EXTMIN',
      '10', extMinX.toFixed(3),
      '20', extMinY.toFixed(3),
      '30', '0.000'
    );
    lines.push(
      '9', '$EXTMAX',
      '10', extMaxX.toFixed(3),
      '20', extMaxY.toFixed(3),
      '30', '0.000'
    );
    lines.push(
      '9', '$LIMMIN',
      '10', extMinX.toFixed(3),
      '20', extMinY.toFixed(3)
    );
    lines.push(
      '9', '$LIMMAX',
      '10', extMaxX.toFixed(3),
      '20', extMaxY.toFixed(3)
    );
    lines.push(
      '9', '$VIEWCTR',
      '10', centerX.toFixed(3),
      '20', centerY.toFixed(3)
    );
    lines.push(
      '9', '$VIEWSIZE',
      '40', viewHeight.toFixed(3)
    );
    lines.push('0', 'ENDSEC');

    // 2. TABLES SECTION
    lines.push('0', 'SECTION', '2', 'TABLES');

    // Viewports Table (Active Viewport - opens directly framed & zoomed to fit on the layout)
    lines.push('0', 'TABLE', '2', 'VPORT', '70', '1');
    lines.push(
      '0', 'VPORT',
      '2', '*ACTIVE',
      '70', '0',
      '10', '0.0',
      '20', '0.0',
      '11', '1.0',
      '21', '1.0',
      '12', centerX.toFixed(3),
      '22', centerY.toFixed(3),
      '13', '0.0',
      '23', '0.0',
      '14', '10.0',
      '24', '10.0',
      '15', '10.0',
      '25', '10.0',
      '16', '0.0',
      '26', '0.0',
      '36', '1.0',
      '17', '0.0',
      '27', '0.0',
      '37', '0.0',
      '40', viewHeight.toFixed(3),
      '41', aspectRatio.toFixed(4),
      '42', '50.0',
      '43', '0.0',
      '44', '0.0',
      '50', '0.0',
      '51', '0.0',
      '71', '0',
      '72', '1000',
      '73', '1',
      '74', '3',
      '75', '0',
      '76', '0',
      '77', '0',
      '78', '0'
    );
    lines.push('0', 'ENDTAB');

    // Linetypes
    lines.push('0', 'TABLE', '2', 'LTYPE', '70', '2');
    lines.push(
      '0', 'LTYPE',
      '2', 'CONTINUOUS',
      '70', '0',
      '3', 'Solid line',
      '72', '65',
      '73', '0',
      '40', '0.0'
    );
    lines.push(
      '0', 'LTYPE',
      '2', 'DASHED',
      '70', '0',
      '3', 'Dashed __ __ __',
      '72', '65',
      '73', '2',
      '40', '20.0',
      '49', '15.0',
      '49', '-5.0'
    );
    lines.push('0', 'ENDTAB');

    // Layers Table
    lines.push('0', 'TABLE', '2', 'LAYER', '70', CAD_EXPORT_LAYERS.length.toString());
    for (const lyr of CAD_EXPORT_LAYERS) {
      lines.push(
        '0', 'LAYER',
        '2', lyr.name,
        '70', '0',
        '62', lyr.color.toString(),
        '6', lyr.linetype
      );
    }
    lines.push('0', 'ENDTAB');
    lines.push('0', 'ENDSEC');

    // 3. ENTITIES SECTION
    lines.push('0', 'SECTION', '2', 'ENTITIES');
    for (const ent of this.entities) {
      lines.push(...ent.lines);
    }
    lines.push('0', 'ENDSEC');
    lines.push('0', 'EOF');

    const output = lines.join('\n');
    // Ensure all degree signs in the entire DXF use standard AutoCAD %%d control sequence (never Â°)
    return output.replace(/Â°/g, '%%d').replace(/°/g, '%%d');
  }

  toDwgBuffer(): Uint8Array {
    const doc = new CadDocument();
    doc.header.version = ACadVersion.AC1032; // AutoCAD 2018-2026 binary standard
    doc.header.showModelSpace = true; // Open directly in Model Space with dark background & drawing visible (prevents empty white paper space)
    doc.header.tileModeEnabled = true; // TILEMODE = 1 (Model Space active)

    const extMinX = Number.isFinite(this.minX) ? this.minX - 20 : 0;
    const extMinY = Number.isFinite(this.minY) ? this.minY - 20 : 0;
    const extMaxX = Number.isFinite(this.maxX) ? this.maxX + 20 : 1000;
    const extMaxY = Number.isFinite(this.maxY) ? this.maxY + 20 : 1000;
    const centerX = (extMinX + extMaxX) / 2;
    const centerY = (extMinY + extMaxY) / 2;
    const spanX = Math.max(10, extMaxX - extMinX);
    const spanY = Math.max(10, extMaxY - extMinY);
    const viewHeight = spanY * 1.15;
    const aspectRatio = spanX / (spanY || 1);

    // Frame the active viewport so DWG opens directly centered and zoomed to fit
    const activeVp = Array.from(doc.vPorts).find((v) => v.name.toLowerCase() === '*active');
    if (activeVp) {
      activeVp.center = new XY(centerX, centerY);
      activeVp.viewHeight = viewHeight;
      activeVp.aspectRatio = aspectRatio;
    }

    if (doc.modelSpace && doc.modelSpace.layout) {
      doc.modelSpace.layout.minExtents = new XYZ(extMinX, extMinY, 0);
      doc.modelSpace.layout.maxExtents = new XYZ(extMaxX, extMaxY, 0);
      doc.modelSpace.layout.minLimits = new XY(extMinX, extMinY);
      doc.modelSpace.layout.maxLimits = new XY(extMaxX, extMaxY);
    }

    const layerMap = new Map<string, AcadLayer>();
    for (const lyrDef of CAD_EXPORT_LAYERS) {
      if (lyrDef.name === '0') {
        const lyr0 = doc.layers.get('0');
        if (lyr0) {
          lyr0.color = new AcadColor(lyrDef.color);
          layerMap.set('0', lyr0);
        }
        continue;
      }
      const lyr = new AcadLayer();
      lyr.name = lyrDef.name;
      lyr.color = new AcadColor(lyrDef.color);
      doc.layers.add(lyr);
      layerMap.set(lyrDef.name, lyr);
    }

    for (const item of this.structured) {
      let lyr = layerMap.get(item.layer);
      if (!lyr) {
        lyr = new AcadLayer();
        lyr.name = item.layer;
        lyr.color = new AcadColor(7);
        doc.layers.add(lyr);
        layerMap.set(item.layer, lyr);
      }

      if (item.kind === 'line') {
        const line = new AcadLine();
        line.startPoint = new XYZ(item.x1, item.y1, 0);
        line.endPoint = new XYZ(item.x2, item.y2, 0);
        if (lyr) line.layer = lyr;
        doc.modelSpace.entities.add(line);
      } else if (item.kind === 'circle') {
        const circ = new AcadCircle();
        circ.center = new XYZ(item.cx, item.cy, 0);
        circ.radius = Math.max(0.1, item.radius);
        if (lyr) circ.layer = lyr;
        doc.modelSpace.entities.add(circ);
      } else if (item.kind === 'text') {
        const txt = new AcadText();
        txt.insertPoint = new XYZ(item.x, item.y, 0);
        txt.alignmentPoint = new XYZ(item.x, item.y, 0);
        txt.value = item.text;
        txt.height = Math.max(0.5, item.height);
        txt.rotation = ((item.rotationDeg % 360) * Math.PI) / 180;

        if (item.halign === 'center') txt.horizontalAlignment = TextHorizontalAlignment.Center;
        else if (item.halign === 'right') txt.horizontalAlignment = TextHorizontalAlignment.Right;
        else txt.horizontalAlignment = TextHorizontalAlignment.Left;

        if (item.valign === 'bottom') txt.verticalAlignment = TextVerticalAlignmentType.Bottom;
        else if (item.valign === 'middle') txt.verticalAlignment = TextVerticalAlignmentType.Middle;
        else if (item.valign === 'top') txt.verticalAlignment = TextVerticalAlignmentType.Top;
        else txt.verticalAlignment = TextVerticalAlignmentType.Baseline;

        if (lyr) txt.layer = lyr;
        doc.modelSpace.entities.add(txt);
      }
    }

    return DwgWriter.writeToBuffer(doc);
  }
}

/**
 * Generates an AutoCAD ASCII DXF (Release 12 / 2000 AC1009) string for a Cadastral Plan.
 * Exports the plot along with the full sheet layout or selected components.
 * In v3.2.4, remote control points are EXCLUDED by default to ensure AutoCAD zoom-to-fit
 * frames the parcel cleanly without miles of empty space.
 */
export function buildCadastralPlanDxfBuilder(
  config: CadastralPlanConfig,
  areaStats?: CadastralAreaStats,
  boundarySchedule?: CadastralBoundaryScheduleRow[],
  options?: CadastralDxfExportOptions
): { builder: DxfBuilder; fallbackMin: [number, number]; fallbackMax: [number, number] } {
  const opts: Required<CadastralDxfExportOptions> = {
    includeLayoutBorder: options?.includeLayoutBorder ?? true,
    includeHeader: options?.includeHeader ?? true,
    includeParcelBoundary: options?.includeParcelBoundary ?? true,
    includeBeacons: options?.includeBeacons ?? true,
    includeBearingsDistances: options?.includeBearingsDistances ?? false, // False by default: all bearings & distances are in the PLAN DATA Table
    includeDataTable: options?.includeDataTable ?? true,
    includeNorthArrow: options?.includeNorthArrow ?? true,
    includeFooter: options?.includeFooter ?? true,
    includeRoads: options?.includeRoads ?? true,
    includeGridLines: options?.includeGridLines ?? (config.showGridLines === true),
    includeGridLabels: options?.includeGridLabels ?? (config.showGridValues === true),
    includeControlPoints: options?.includeControlPoints ?? false, // False by default
    includeDiagramOfSurvey: options?.includeDiagramOfSurvey ?? (options?.includeControlPoints ?? false),
    format: options?.format ?? 'dxf',
    tablePlacement: options?.tablePlacement ?? 'top',
    northArrowPlacement: options?.northArrowPlacement ?? 'left',
  };

  const builder = new DxfBuilder();

  // Filter out any control station reference points so they are never drawn as parcel boundary vertices
  const rawBeacons = config.beacons || [];
  const plotOnlyBeacons = rawBeacons.filter((b) => !isControlStationName(b.name, config));
  const beacons = plotOnlyBeacons.length >= 2 ? plotOnlyBeacons : rawBeacons;
  const eastings = beacons.map((b) => b.eastingFt);
  const northings = beacons.map((b) => b.northingFt);

  // Compute paper & layout metrics
  const gridInfo = getGridLinesForPaperSize(config);
  const { mapBoxWidth, mapBoxHeight, scaleFactor } = getMapBoxDimensionsForPaper(config.paperSize);
  const paperDim = getPaperDimensions(config.paperSize);
  const layout = computeCadastralCanvasLayout(config, gridInfo, mapBoxWidth, mapBoxHeight);

  const {
    gridLeft,
    gridTop,
    gridRight,
    gridBottom,
    gridInnerWidth,
    gridInnerHeight,
    toSvgX,
    toSvgY,
    fromSvgX,
    fromSvgY,
  } = layout;

  const eMin = gridInfo.gridEastingMin;
  const eMax = gridInfo.gridEastingMax;
  const nMin = gridInfo.gridNorthingMin;
  const nMax = gridInfo.gridNorthingMax;

  const spanE = eMax - eMin || 1000;
  const feetPerPx = spanE / Math.max(50, gridInnerWidth);

  // Master sheet extents based on Site Plan layout length (2,253 ft) & width (1,534 ft) (v3.3.3)
  // Per statutory cadastral layout standard (and user diagram):
  // Portrait: Horizontal width is 1,534 ft (layoutWidthFt) & vertical length/height is 2,253 ft (layoutLengthFt).
  // Landscape: Horizontal length is 2,253 ft & vertical width is 1,534 ft.
  const layoutLengthFt = config.layoutLengthFt !== undefined && config.layoutLengthFt > 0
    ? config.layoutLengthFt
    : DEFAULT_LAYOUT_LENGTH_FT;
  const layoutWidthFt = config.layoutWidthFt !== undefined && config.layoutWidthFt > 0
    ? config.layoutWidthFt
    : DEFAULT_LAYOUT_WIDTH_FT;

  const isLandscape = config.orientation === 'landscape';
  const sheetWidthFt = isLandscape ? layoutLengthFt : layoutWidthFt;  // 1,534 ft in portrait
  const sheetHeightFt = isLandscape ? layoutWidthFt : layoutLengthFt; // 2,253 ft in portrait

  // Center sheet around the map neatline
  const neatlineCenterE = (eMin + eMax) / 2;
  const neatlineCenterN = (nMin + nMax) / 2;

  const sheetLeft = neatlineCenterE - sheetWidthFt / 2;
  const sheetRight = neatlineCenterE + sheetWidthFt / 2;
  const sheetBottom = neatlineCenterN - sheetHeightFt / 2;
  const sheetTop = neatlineCenterN + sheetHeightFt / 2;

  const marginFt = 16 * scaleFactor * feetPerPx;

  const headerTop = sheetTop - marginFt;
  const headerHeight = 150 * scaleFactor * feetPerPx;
  const headerBottom = headerTop - headerHeight;
  const headerWidth = sheetRight - sheetLeft - 2 * marginFt;
  const headerLeft = sheetLeft + marginFt;
  const headerRight = sheetRight - marginFt;
  const headerCenterX = (headerLeft + headerRight) / 2;

  const footerBottom = sheetBottom + marginFt;
  const footerHeight = 140 * scaleFactor * feetPerPx;
  const footerTop = footerBottom + footerHeight;
  const footerWidth = sheetRight - sheetLeft - 2 * marginFt;
  const footerLeft = sheetLeft + marginFt;
  const footerRight = sheetRight - marginFt;

  // -------------------------------------------------------------
  // 1. MASTER SHEET BORDER & MARGIN NEATLINES
  // -------------------------------------------------------------
  if (opts.includeLayoutBorder) {
    // Outer Sheet Edge
    builder.addRect('SHEET_BORDER', sheetLeft, sheetBottom, sheetRight, sheetTop);
    // Inner Margin Border
    builder.addRect(
      'SHEET_BORDER',
      sheetLeft + marginFt,
      sheetBottom + marginFt,
      sheetRight - marginFt,
      sheetTop - marginFt
    );
  }

  // -------------------------------------------------------------
  // 2. HEADER SECTION (Title, Client, Scale, Locality/District/Region)
  // -------------------------------------------------------------
  if (opts.includeHeader) {
    // Header outer box & horizontal dividers
    builder.addRect('HEADER_TITLE', headerLeft, headerBottom, headerRight, headerTop);

    const titleDividerY = headerTop - 95 * scaleFactor * feetPerPx;
    builder.addLine('HEADER_TITLE', headerLeft, titleDividerY, headerRight, titleDividerY);

    // Main Title: "PLAN OF LAND"
    builder.addText(
      'HEADER_TITLE',
      headerCenterX,
      headerTop - 25 * scaleFactor * feetPerPx,
      config.title || 'PLAN OF LAND',
      18 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );

    // Client Name
    builder.addText(
      'HEADER_TITLE',
      headerCenterX,
      headerTop - 48 * scaleFactor * feetPerPx,
      `FOR: ${(config.clientNames || '').toUpperCase()}`,
      11 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );

    // Legend Description
    builder.addText(
      'HEADER_TITLE',
      headerCenterX,
      headerTop - 66 * scaleFactor * feetPerPx,
      `- ${config.legendDescription || 'Shewn Edged Pink'} -`,
      9 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );

    // Scale & Computed Area Bar
    const scaleBarY = headerTop - 83 * scaleFactor * feetPerPx;
    const computedAreaText = areaStats
      ? `Area = ${areaStats.acres.toFixed(2)} Acres Or ${areaStats.hectares.toFixed(2)} Hectares`
      : `Scale 1 : ${(config.scaleRatio || 2500).toLocaleString()}`;

    builder.addText(
      'HEADER_TITLE',
      headerLeft + 20 * feetPerPx,
      scaleBarY,
      config.scaleText || `Scale 1 : ${(config.scaleRatio || 2500).toLocaleString()}`,
      8.5 * scaleFactor * feetPerPx,
      'left',
      'middle'
    );

    builder.addText(
      'HEADER_TITLE',
      headerRight - 20 * feetPerPx,
      scaleBarY,
      computedAreaText,
      8.5 * scaleFactor * feetPerPx,
      'right',
      'middle'
    );

    // 3-Column Locality / District / Region Grid
    const col1X = headerLeft + headerWidth / 3;
    const col2X = headerLeft + (2 * headerWidth) / 3;
    builder.addLine('HEADER_TITLE', col1X, headerBottom, col1X, titleDividerY);
    builder.addLine('HEADER_TITLE', col2X, headerBottom, col2X, titleDividerY);

    const locLabelY = titleDividerY - 16 * scaleFactor * feetPerPx;
    const locValY = titleDividerY - 36 * scaleFactor * feetPerPx;

    // Column 1: Locality
    builder.addText(
      'HEADER_TITLE',
      headerLeft + headerWidth / 6,
      locLabelY,
      'LOCALITY',
      7.5 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
    builder.addText(
      'HEADER_TITLE',
      headerLeft + headerWidth / 6,
      locValY,
      (config.locality || '').toUpperCase(),
      10 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );

    // Column 2: District
    builder.addText(
      'HEADER_TITLE',
      headerCenterX,
      locLabelY,
      'DISTRICT',
      7.5 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
    builder.addText(
      'HEADER_TITLE',
      headerCenterX,
      locValY,
      (config.district || '').toUpperCase(),
      10 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );

    // Column 3: Region
    builder.addText(
      'HEADER_TITLE',
      headerRight - headerWidth / 6,
      locLabelY,
      'REGION',
      7.5 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
    builder.addText(
      'HEADER_TITLE',
      headerRight - headerWidth / 6,
      locValY,
      (config.region || '').toUpperCase(),
      10 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
  }

  // -------------------------------------------------------------
  // 3. STATUTORY 3-COLUMN SURVEYOR CERTIFICATION FOOTER
  // -------------------------------------------------------------
  if (opts.includeFooter) {
    builder.addRect('CERTIFICATE_FOOTER', footerLeft, footerBottom, footerRight, footerTop);

    // Statutory Footnote right above the footer: "NB: COORDINATES ARE BASED ON NEW CORS" (v3.3.5)
    builder.addText(
      'CERTIFICATE_FOOTER',
      footerLeft + 12 * feetPerPx,
      footerTop + 8 * scaleFactor * feetPerPx,
      config.footnoteText || 'NB: COORDINATES ARE BASED ON NEW CORS',
      6.0 * scaleFactor * feetPerPx,
      'left',
      'bottom'
    );

    // Default Statutory division: Surveyor 56%, APPROVED SEAL 18%, APPROVED BY 26%
    const footerCols = config.footerColumnWidths || [56, 18, 26];
    const fCol1Right = footerLeft + (footerWidth * footerCols[0]) / 100;
    const fCol2Right = fCol1Right + (footerWidth * footerCols[1]) / 100;

    builder.addLine('CERTIFICATE_FOOTER', fCol1Right, footerBottom, fCol1Right, footerTop);
    builder.addLine('CERTIFICATE_FOOTER', fCol2Right, footerBottom, fCol2Right, footerTop);

    // Footer Column 1: Licensed Surveyor's Declaration
    // Strictly formatted into 5 bounded lines matching statutory standard and reference image:
    // Line 1: I,  [SURVEYOR NAME],  licensed surveyor,
    // Line 2: certify that this plan is faithfully and correctly
    // Line 3: executed and accurately shows the land
    // Line 4: within the limits of the description given
    // Line 5: to me by my client.
    const prefix = (config.surveyorDeclarationPrefix || 'I,').trim();
    const surveyorNameClean = (config.surveyorName || 'DANIEL ODOTEI BROWN').trim().toUpperCase();

    const decLines = [
      `${prefix}  ${surveyorNameClean},  licensed surveyor,`,
      'certify that this plan is faithfully and correctly',
      'executed and accurately shows the land',
      'within the limits of the description given',
      'to me by my client.',
    ];

    const col1Width = fCol1Right - footerLeft;
    const col1Margin = 14 * scaleFactor * feetPerPx;

    // Use crisp font size scaled to sheet dimensions
    const decFontSize = 5.2 * scaleFactor * feetPerPx;
    const lineSpacing = 11.0 * scaleFactor * feetPerPx;
    const textStartY = footerTop - 18 * scaleFactor * feetPerPx;

    decLines.forEach((dLine, idx) => {
      builder.addText(
        'CERTIFICATE_FOOTER',
        footerLeft + col1Margin,
        textStartY - idx * lineSpacing,
        dLine,
        decFontSize,
        'left',
        'middle'
      );
    });

    // Bottom section of Column 1:
    // Bottom Left: Date.19/07/2022
    // Bottom Right: ................................... above LICENSED SURVEYOR NO; 275
    const bottomBaselineY = footerBottom + 16 * scaleFactor * feetPerPx;
    const dateLabel = (config.surveyorDateLabel || 'Date.').trim();
    const dateValue = (config.surveyDate || '19/07/2022').trim();
    const fullDateText = dateLabel.endsWith('.') || dateLabel.endsWith(':') || dateLabel.endsWith(' ')
      ? `${dateLabel}${dateValue}`
      : `${dateLabel}.${dateValue}`;

    builder.addText(
      'CERTIFICATE_FOOTER',
      footerLeft + col1Margin,
      bottomBaselineY,
      fullDateText,
      6.2 * scaleFactor * feetPerPx,
      'left',
      'middle'
    );

    // Signature dotted line and License number aligned under signature in right half of Column 1
    // Centered at 72% across Column 1 width with >45 ft safety margin before fCol1Right
    const sigBlockCenterX = footerLeft + col1Width * 0.72;
    const signDottedLine = config.surveyorSignLine || '...................................';
    const licLabel = (config.surveyorLicenseLabel || 'LICENSED SURVEYOR NO;').trim();
    const licNoClean = (config.surveyorLicenseNo || '275').replace(/^No\.?\s*/i, '').trim();
    const fullLicText = `${licLabel} ${licNoClean}`.replace(';;', ';');

    builder.addText(
      'CERTIFICATE_FOOTER',
      sigBlockCenterX,
      bottomBaselineY + 16 * scaleFactor * feetPerPx,
      signDottedLine,
      6.2 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );

    builder.addText(
      'CERTIFICATE_FOOTER',
      sigBlockCenterX,
      bottomBaselineY,
      fullLicText,
      6.2 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );

    // Footer Column 2: APPROVED SEAL (Empty stamping box with heading)
    const f2CenterX = (fCol1Right + fCol2Right) / 2;
    builder.addText(
      'CERTIFICATE_FOOTER',
      f2CenterX,
      footerTop - 18 * scaleFactor * feetPerPx,
      config.approvedSealTitle || 'APPROVED SEAL',
      8.5 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
    builder.addLine(
      'CERTIFICATE_FOOTER',
      fCol1Right,
      footerTop - 28 * scaleFactor * feetPerPx,
      fCol2Right,
      footerTop - 28 * scaleFactor * feetPerPx
    );

    // Footer Column 3: APPROVED BY
    // .......................................
    // Regional Surveyor, GAR
    // For Director of Surveys
    const f3CenterX = (fCol2Right + footerRight) / 2;
    builder.addText(
      'CERTIFICATE_FOOTER',
      f3CenterX,
      footerTop - 18 * scaleFactor * feetPerPx,
      config.approvedHeaderText || 'APPROVED BY',
      8.5 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
    builder.addLine(
      'CERTIFICATE_FOOTER',
      fCol2Right,
      footerTop - 28 * scaleFactor * feetPerPx,
      footerRight,
      footerTop - 28 * scaleFactor * feetPerPx
    );

    // Signature dotted line: .......................................
    const regSignLine = config.regionalSignLine || '.......................................';
    builder.addText(
      'CERTIFICATE_FOOTER',
      f3CenterX,
      footerTop - 56 * scaleFactor * feetPerPx,
      regSignLine,
      6.0 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );

    // Regional Surveyor, GAR (GAR is beside Regional Surveyor on same line)
    const regSurveyorTitle = (config.regionalSurveyorTitle || 'Regional Surveyor,').trim();
    const regCode = (config.regionalSurveyorCode || 'GAR').trim();
    const regionalSurveyorLine = regSurveyorTitle.endsWith(',')
      ? `${regSurveyorTitle} ${regCode}`
      : `${regSurveyorTitle}, ${regCode}`;

    builder.addText(
      'CERTIFICATE_FOOTER',
      f3CenterX,
      footerTop - 76 * scaleFactor * feetPerPx,
      regionalSurveyorLine,
      6.2 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );

    // For Director of Surveys (Capitalize Each Word, NOT all caps)
    const forDirectorRaw = (config.forDirectorTitle || 'For Director of Surveys').trim();
    const forDirectorTitle = (forDirectorRaw === forDirectorRaw.toUpperCase() && forDirectorRaw.length > 5)
      ? 'For Director of Surveys'
      : forDirectorRaw;

    builder.addText(
      'CERTIFICATE_FOOTER',
      f3CenterX,
      footerTop - 96 * scaleFactor * feetPerPx,
      forDirectorTitle,
      6.0 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
  }

  // -------------------------------------------------------------
  // 4. MAP NEATLINE & PLOT BOUNDARY (in Ghana Grid EPSG:2136)
  // -------------------------------------------------------------
  if (opts.includeParcelBoundary || opts.includeLayoutBorder) {
    builder.addRect('GRID_NEATLINE', eMin, nMin, eMax, nMax);
  }

  // Plot Boundary Polyline
  if (opts.includeParcelBoundary && beacons.length >= 2) {
    const boundaryPoints: [number, number][] = beacons.map((b) => [b.eastingFt, b.northingFt]);
    builder.addPolyline('PARCEL_BOUNDARY', boundaryPoints, true);
  }

  // Survey Beacons (Markers, Circles, Text Labels)
  const beaconRadius = Math.max(2.5, 3.5 * scaleFactor * feetPerPx);
  if (opts.includeBeacons) {
    beacons.forEach((b) => {
      // Circle marker
      builder.addCircle('BEACONS', b.eastingFt, b.northingFt, beaconRadius);

      // Cross marker inside circle
      builder.addLine(
        'BEACONS',
        b.eastingFt - beaconRadius * 1.3,
        b.northingFt,
        b.eastingFt + beaconRadius * 1.3,
        b.northingFt
      );
      builder.addLine(
        'BEACONS',
        b.eastingFt,
        b.northingFt - beaconRadius * 1.3,
        b.eastingFt,
        b.northingFt + beaconRadius * 1.3
      );

      // Beacon Name / Plot Corner Label (Default text height: 10 by default in v3.3.3)
      const cornerTextH = config.cornerTextHeight !== undefined && config.cornerTextHeight > 0
        ? config.cornerTextHeight
        : DEFAULT_CORNER_TEXT_HEIGHT;
      const offsetX = (b.offsetX || 8) * feetPerPx;
      const offsetY = (b.offsetY || 8) * feetPerPx;
      builder.addText(
        'BEACON_LABELS',
        b.eastingFt + offsetX,
        b.northingFt + offsetY,
        b.name,
        cornerTextH,
        'left',
        'baseline'
      );
    });
  }

  // Bearing & Distance Annotations along Boundary Edges
  if (opts.includeBearingsDistances && beacons.length >= 2) {
    const n = beacons.length;
    for (let i = 0; i < n; i++) {
      const cur = beacons[i];
      const next = beacons[(i + 1) % n];

      const { bearingFormatted, distanceFt, bearingDeg } = calculateBearingAndDistance(
        cur.eastingFt,
        cur.northingFt,
        next.eastingFt,
        next.northingFt
      );

      const midE = (cur.eastingFt + next.eastingFt) / 2;
      const midN = (cur.northingFt + next.northingFt) / 2;

      // Calculate perpendicular normal to offset label outward
      const dE = next.eastingFt - cur.eastingFt;
      const dN = next.northingFt - cur.northingFt;
      const len = Math.sqrt(dE * dE + dN * dN) || 1;
      const normE = -dN / len;
      const normN = dE / len;
      const offsetDist = 8 * scaleFactor * feetPerPx;

      // Text rotation parallel to line
      let rot = (Math.atan2(dN, dE) * 180) / Math.PI;
      if (rot < 0) rot += 360;
      if (rot > 90 && rot < 270) {
        rot = (rot + 180) % 360; // Keep text upright
      }

      builder.addText(
        'BEARINGS_DISTANCES',
        midE + normE * offsetDist,
        midN + normN * offsetDist,
        `${bearingFormatted}   ${distanceFt.toFixed(1)}'`,
        5.5 * scaleFactor * feetPerPx,
        'center',
        'middle',
        rot
      );
    }
  }

  // -------------------------------------------------------------
  // 4B. ROAD RESERVATIONS & RIGHT-OF-WAY (Layer: ROADS)
  // -------------------------------------------------------------
  if (opts.includeRoads && config.roads && config.roads.length > 0 && beacons.length >= 2) {
    const computedRoads = computeAllRoadGeometries(config.roads, beacons);
    for (const geom of computedRoads) {
      // 1. Parallel Offset Road Line
      builder.addLine(
        'ROADS',
        geom.offsetLine.extendedStart.eastingFt,
        geom.offsetLine.extendedStart.northingFt,
        geom.offsetLine.extendedEnd.eastingFt,
        geom.offsetLine.extendedEnd.northingFt,
        'CONTINUOUS'
      );

      // 2. Optional Centerline of road
      if (geom.road.showCenterline) {
        builder.addLine(
          'ROADS',
          geom.centerline.extendedStart.eastingFt,
          geom.centerline.extendedStart.northingFt,
          geom.centerline.extendedEnd.eastingFt,
          geom.centerline.extendedEnd.northingFt,
          'DASHED'
        );
      }

      // 3. Text annotation along the road corridor
      if (geom.effectiveLabel) {
        const midE = (geom.centerline.start.eastingFt + geom.centerline.end.eastingFt) / 2;
        const midN = (geom.centerline.start.northingFt + geom.centerline.end.northingFt) / 2;
        const dE = geom.centerline.end.eastingFt - geom.centerline.start.eastingFt;
        const dN = geom.centerline.end.northingFt - geom.centerline.start.northingFt;
        let rot = (Math.atan2(dN, dE) * 180) / Math.PI;
        if (rot < 0) rot += 360;
        if (rot > 90 && rot < 270) {
          rot = (rot + 180) % 360; // Keep text readable upright
        }

        builder.addText(
          'ROADS',
          midE,
          midN,
          geom.effectiveLabel.toUpperCase(),
          5.5 * scaleFactor * feetPerPx,
          'center',
          'middle',
          rot
        );
      }
    }
  }

  // -------------------------------------------------------------
  // 4C. REFERENCE TIE LINES & REMOTE CONTROL STATIONS (v3.2.4)
  // Excluded by default so AutoCAD Zoom to Fit will not zoom miles away!
  // -------------------------------------------------------------
  if (opts.includeControlPoints) {
    if (config.tieLines && config.tieLines.length > 0) {
      config.tieLines.forEach((tie) => {
        const targetB = beacons.find((b) => b.name === tie.beaconTo) || beacons[0];
        if (targetB && tie.eastingY && tie.northingX) {
          // Tie Line (dashed)
          builder.addLine(
            'TIE_LINES',
            tie.eastingY,
            tie.northingX,
            targetB.eastingFt,
            targetB.northingFt,
            'DASHED'
          );

          // Reference station circle
          builder.addCircle('TIE_LINES', tie.eastingY, tie.northingX, beaconRadius * 1.5);
          builder.addText(
            'TIE_LINES',
            tie.eastingY + 8 * feetPerPx,
            tie.northingX + 8 * feetPerPx,
            tie.beaconFrom,
            7.0 * scaleFactor * feetPerPx,
            'left',
            'baseline'
          );

          const tieMidE = (tie.eastingY + targetB.eastingFt) / 2;
          const tieMidN = (tie.northingX + targetB.northingFt) / 2;
          const tieBearing = formatBearingCustom(tie.bearingDeg, tie.bearingMin, undefined, config.tableBearingFormat || 'dm', config.tableBearingDecimals);
          const tieDist = formatDistanceCustom(tie.distanceFt, config.tableDistanceDecimals !== undefined ? config.tableDistanceDecimals : 1, config.tableDistanceShowUnit);

          builder.addText(
            'TIE_LINES',
            tieMidE,
            tieMidN,
            `TIE: ${tieBearing}  ${tieDist}`,
            5.5 * scaleFactor * feetPerPx,
            'center',
            'middle'
          );
        }
      });
    } else if (config.controlPoint && beacons.length > 0) {
      const cp = config.controlPoint;
      const targetB = beacons[0];
      const leg = calculateBearingAndDistance(cp.eastingFt, cp.northingFt, targetB.eastingFt, targetB.northingFt);
      builder.addLine('TIE_LINES', cp.eastingFt, cp.northingFt, targetB.eastingFt, targetB.northingFt, 'DASHED');
      builder.addCircle('TIE_LINES', cp.eastingFt, cp.northingFt, beaconRadius * 1.5);
      builder.addText(
        'TIE_LINES',
        cp.eastingFt + 8 * feetPerPx,
        cp.northingFt + 8 * feetPerPx,
        cp.name,
        7.0 * scaleFactor * feetPerPx,
        'left',
        'baseline'
      );
      const legBearing = formatBearingCustom(leg.bearingDeg, leg.bearingMin, leg.bearingSec, config.tableBearingFormat || 'dm', config.tableBearingDecimals);
      const legDist = formatDistanceCustom(leg.distanceFt, config.tableDistanceDecimals !== undefined ? config.tableDistanceDecimals : 1, config.tableDistanceShowUnit);
      builder.addText(
        'TIE_LINES',
        (cp.eastingFt + targetB.eastingFt) / 2,
        (cp.northingFt + targetB.northingFt) / 2,
        `TIE: ${legBearing}  ${legDist}`,
        5.5 * scaleFactor * feetPerPx,
        'center',
        'middle'
      );
    }
  }

  // Parcel Centroid Area Text - Omitted per Ghanaian cadastral standards (area is already in Title Block Header)

  // -------------------------------------------------------------
  // 5. VECTOR NORTH ARROW
  // -------------------------------------------------------------
  if (opts.includeNorthArrow) {
    const naPlacement = opts.northArrowPlacement || 'left';
    // Default 'left': In the middle of the 236 ft distance between layout neatline and grid = 118 ft from eastings grid line on the left (v3.3.5)
    let naX = eMin - 118;
    let naY = (nMin + nMax) / 2;

    if (config.northArrowPosition && (config.northArrowPosition.x !== 0 || config.northArrowPosition.y !== 0)) {
      // 1:1 mapping from canvas pixel coordinates to DXF/DWG ground survey coordinates
      naX = fromSvgX(config.northArrowPosition.x);
      naY = fromSvgY(config.northArrowPosition.y + 25 * scaleFactor);
    } else if (naPlacement === 'top_left') {
      naX = eMin - 118;
      naY = nMax - 60 * scaleFactor * feetPerPx;
    } else if (naPlacement === 'top_right') {
      naX = eMax + 60 * scaleFactor * feetPerPx;
      naY = nMax - 60 * scaleFactor * feetPerPx;
    } else if (naPlacement === 'bottom_right') {
      naX = eMax + 60 * scaleFactor * feetPerPx;
      naY = nMin + 70 * scaleFactor * feetPerPx;
    } else if (naPlacement === 'bottom_left') {
      naX = eMin - 118;
      naY = nMin + 70 * scaleFactor * feetPerPx;
    }

    const naSize = 40 * scaleFactor * feetPerPx;

    // Arrow shaft
    builder.addLine('NORTH_ARROW', naX, naY - naSize / 2, naX, naY + naSize / 2);
    // Arrow pointer wings
    builder.addLine('NORTH_ARROW', naX - naSize / 4, naY + naSize / 4, naX, naY + naSize / 2);
    builder.addLine('NORTH_ARROW', naX + naSize / 4, naY + naSize / 4, naX, naY + naSize / 2);
    builder.addLine('NORTH_ARROW', naX - naSize / 4, naY + naSize / 4, naX, naY);
    builder.addLine('NORTH_ARROW', naX + naSize / 4, naY + naSize / 4, naX, naY);
    // "N" Label at top
    builder.addText(
      'NORTH_ARROW',
      naX,
      naY + naSize / 2 + 8 * feetPerPx,
      'N',
      10 * scaleFactor * feetPerPx,
      'center',
      'bottom'
    );

    // Reference Meridian text under North Arrow
    if (config.referenceMeridian) {
      const merLines = config.referenceMeridian.split('\n');
      merLines.forEach((mLine, mIdx) => {
        builder.addText(
          'NORTH_ARROW',
          naX,
          naY - naSize / 2 - (10 + mIdx * 10) * scaleFactor * feetPerPx,
          mLine.replace('°', '%%d'),
          4.5 * scaleFactor * feetPerPx,
          'center',
          'middle'
        );
      });
    }
  }

  // -------------------------------------------------------------
  // 6. OFFICIAL PLAN DATA TABLE (6-COLUMN STATUTORY SCHEDULE)
  // -------------------------------------------------------------
  let scheduleRows = boundarySchedule || [];
  if (scheduleRows.length === 0 && config.beacons && config.beacons.length >= 2) {
    scheduleRows = [];
    for (let i = 0; i < config.beacons.length; i++) {
      const bFrom = config.beacons[i];
      const bTo = config.beacons[(i + 1) % config.beacons.length];
      const leg = calculateBearingAndDistance(bFrom.eastingFt, bFrom.northingFt, bTo.eastingFt, bTo.northingFt);
      scheduleRows.push({
        id: `sched_auto_${i}`,
        beaconFrom: bFrom.name,
        northingX: bFrom.northingFt,
        eastingY: bFrom.eastingFt,
        bearingDeg: leg.bearingDeg,
        bearingMin: leg.bearingMin,
        bearingSec: leg.bearingSec,
        distanceFt: leg.distanceFt,
        beaconTo: bTo.name,
      });
    }
  }

  if (opts.includeDataTable && (scheduleRows.length > 0 || (opts.includeControlPoints && config.tieLines && config.tieLines.length > 0))) {
    // Collect all data rows: Tie lines first (italic/control), then parcel boundary, then custom rows
    interface PlanDataTableRow {
      beaconFrom: string;
      northingX: string;
      eastingY: string;
      bearingFormatted: string;
      distanceFormatted: string;
      beaconTo: string;
      isTieLine?: boolean;
    }

    const distanceDecimals = config.tableDistanceDecimals !== undefined ? config.tableDistanceDecimals : 1;
    const bearingFormat = config.tableBearingFormat || 'dm';
    const bearingDecimals = config.tableBearingDecimals !== undefined ? config.tableBearingDecimals : (bearingFormat === 'dm' ? 0 : 1);
    const showDistanceUnit = config.tableDistanceShowUnit === true;

    const tableDataRows: PlanDataTableRow[] = [];

    // 1. Official tie lines from survey control stations (included ONLY when control points toggle selected)
    const controlStationNames = new Set<string>();
    if (config.controlPoint?.name) controlStationNames.add(config.controlPoint.name.trim().toUpperCase());
    if (config.closurePoint?.name) controlStationNames.add(config.closurePoint.name.trim().toUpperCase());
    config.tieLines?.forEach((tl) => {
      if (tl.beaconFrom) controlStationNames.add(tl.beaconFrom.trim().toUpperCase());
    });

    if (opts.includeControlPoints) {
      if (config.tieLines && config.tieLines.length > 0) {
        config.tieLines.forEach((tl) => {
          tableDataRows.push({
            beaconFrom: tl.beaconFrom || '',
            northingX: (tl.northingX ?? 0).toFixed(2),
            eastingY: (tl.eastingY ?? 0).toFixed(2),
            bearingFormatted: formatBearingCustom(tl.bearingDeg, tl.bearingMin, undefined, bearingFormat, bearingDecimals),
            distanceFormatted: formatDistanceCustom(tl.distanceFt ?? 0, distanceDecimals, showDistanceUnit),
            beaconTo: tl.beaconTo || '',
            isTieLine: true,
          });
        });
      } else if (config.controlPoint && beacons.length > 0) {
        const cp = config.controlPoint;
        const targetB = beacons[0];
        const leg = calculateBearingAndDistance(cp.eastingFt, cp.northingFt, targetB.eastingFt, targetB.northingFt);
        tableDataRows.push({
          beaconFrom: cp.name || 'Control Station',
          northingX: cp.northingFt.toFixed(2),
          eastingY: cp.eastingFt.toFixed(2),
          bearingFormatted: formatBearingCustom(leg.bearingDeg, leg.bearingMin, leg.bearingSec, bearingFormat, bearingDecimals),
          distanceFormatted: formatDistanceCustom(leg.distanceFt, distanceDecimals, showDistanceUnit),
          beaconTo: targetB.name,
          isTieLine: true,
        });
      }
    }

    // 2. Parcel boundary schedule rows (exclude control station rows if toggle is off)
    scheduleRows.forEach((row) => {
      const fromName = (row.beaconFrom || '').trim().toUpperCase();
      const toName = (row.beaconTo || '').trim().toUpperCase();
      if (!opts.includeControlPoints && (controlStationNames.has(fromName) || isControlStationName(row.beaconFrom, config) || isControlStationName(row.beaconTo, config))) {
        return;
      }
      tableDataRows.push({
        beaconFrom: row.beaconFrom,
        northingX: row.northingX.toFixed(2),
        eastingY: row.eastingY.toFixed(2),
        bearingFormatted: formatBearingCustom(row.bearingDeg, row.bearingMin, row.bearingSec, bearingFormat, bearingDecimals),
        distanceFormatted: formatDistanceCustom(row.distanceFt, distanceDecimals, showDistanceUnit),
        beaconTo: row.beaconTo,
        isTieLine: false,
      });
    });

    // 3. Custom rows (if any)
    if (config.customRows && config.customRows.length > 0) {
      config.customRows.forEach((cr) => {
        const bearingStr = cr.bearingDeg !== undefined
          ? formatBearingCustom(Number(cr.bearingDeg) || 0, Number(cr.bearingMin) || 0, undefined, bearingFormat, bearingDecimals)
          : '';
        const distStr = cr.distanceFt !== undefined
          ? (typeof cr.distanceFt === 'number' ? formatDistanceCustom(cr.distanceFt, distanceDecimals, showDistanceUnit) : String(cr.distanceFt))
          : '';
        tableDataRows.push({
          beaconFrom: cr.beaconFrom || '',
          northingX: cr.northingX !== undefined ? (typeof cr.northingX === 'number' ? cr.northingX.toFixed(2) : String(cr.northingX)) : '',
          eastingY: cr.eastingY !== undefined ? (typeof cr.eastingY === 'number' ? cr.eastingY.toFixed(2) : String(cr.eastingY)) : '',
          bearingFormatted: bearingStr,
          distanceFormatted: distStr,
          beaconTo: cr.beaconTo || '',
          isTieLine: false,
        });
      });
    }

    const tableOffset = config.tablePosition || { x: 0, y: 0 };
    const tableScale = config.tableCustomScale || 1.0;
    const tableTextH = config.tableTextHeight !== undefined && config.tableTextHeight > 0 ? config.tableTextHeight : 10;
    const textHeightRatio = tableTextH / 10;
    const isTextHeightExceeded = tableTextH > 10;

    const effectiveScale = tableScale * (isTextHeightExceeded ? textHeightRatio : 1.0);
    const titleRowH = 16 * scaleFactor * feetPerPx * effectiveScale;
    const headerRowH = 22 * scaleFactor * feetPerPx * effectiveScale;
    const rowHeight = 14 * scaleFactor * feetPerPx * effectiveScale;
    const totalTableH = titleRowH + headerRowH + tableDataRows.length * rowHeight;

    // Table width is strictly 900 ft to fit perfectly within two 1,000 ft grid lines with 50 ft margin on each side (or auto-expanded when text height exceeds standard size)
    const baseTableWidth = config.tableCustomWidth
      ? Math.max(260 * scaleFactor * feetPerPx, config.tableCustomWidth * feetPerPx)
      : 900;
    const tableWidth = isTextHeightExceeded ? Math.max(baseTableWidth, 900 * (1 + (textHeightRatio - 1) * 0.72)) : baseTableWidth;

    const interval = config.gridInterval || 1000;
    const plotEastings = beacons.map((b) => b.eastingFt);
    const plotCenterE = plotEastings.length > 0
      ? (Math.min(...plotEastings) + Math.max(...plotEastings)) / 2
      : (eMin + eMax) / 2;

    // Find the 1,000 ft grid interval framing the parcel
    let cellEStart = eMin;
    if (gridInfo.eastings && gridInfo.eastings.length >= 2) {
      for (let i = 0; i < gridInfo.eastings.length - 1; i++) {
        const e0 = gridInfo.eastings[i];
        const e1 = gridInfo.eastings[i + 1];
        if (plotCenterE >= e0 && plotCenterE <= e1) {
          cellEStart = e0;
          break;
        }
      }
    }
    const cellEEnd = cellEStart + interval;
    const cellMidE = (cellEStart + cellEEnd) / 2;

    const tblPlacement = opts.tablePlacement || 'top';
    let tblLeft = cellMidE - tableWidth / 2;
    let tblTop = nMax - 15 * scaleFactor * feetPerPx;

    const plotNorthings = beacons.map((b) => b.northingFt);
    const plotMaxN = plotNorthings.length > 0 ? Math.max(...plotNorthings) : (nMin + nMax) / 2;
    const plotMinN = plotNorthings.length > 0 ? Math.min(...plotNorthings) : (nMin + nMax) / 2;

    const spaceAbove = nMax - plotMaxN;
    const spaceBelow = plotMinN - nMin;

    if (config.tablePosition && (config.tablePosition.x !== 0 || config.tablePosition.y !== 0)) {
      // Precise 1:1 mapping from canvas pixel coordinates to DXF/DWG ground survey coordinates
      tblLeft = fromSvgX(config.tablePosition.x);
      tblTop = fromSvgY(config.tablePosition.y);
    } else if (tblPlacement === 'top') {
      tblLeft = cellMidE - tableWidth / 2;
      // If space above can accommodate table with margin, place at top; otherwise below parcel within two grid lines
      if (spaceAbove >= totalTableH + 30 * scaleFactor * feetPerPx || spaceAbove >= spaceBelow) {
        tblTop = nMax - 15 * scaleFactor * feetPerPx;
      } else {
        tblTop = plotMinN - 30 * scaleFactor * feetPerPx;
      }
    } else if (tblPlacement === 'bottom') {
      tblLeft = cellMidE - tableWidth / 2;
      tblTop = plotMinN - 30 * scaleFactor * feetPerPx;
    } else if (tblPlacement === 'top_right') {
      const tblRight = Math.min(sheetRight - marginFt - 10 * feetPerPx, eMax - 12 * feetPerPx);
      tblLeft = tblRight - tableWidth;
      tblTop = nMax - 12 * scaleFactor * feetPerPx;
    } else if (tblPlacement === 'top_left') {
      tblLeft = Math.max(sheetLeft + marginFt + 10 * feetPerPx, eMin + 12 * feetPerPx);
      tblTop = nMax - 12 * scaleFactor * feetPerPx;
    } else if (tblPlacement === 'bottom_right') {
      const tblRight = Math.min(sheetRight - marginFt - 10 * feetPerPx, eMax - 12 * feetPerPx);
      tblLeft = tblRight - tableWidth;
      tblTop = nMin + totalTableH + 12 * scaleFactor * feetPerPx;
    } else if (tblPlacement === 'bottom_left') {
      tblLeft = Math.max(sheetLeft + marginFt + 10 * feetPerPx, eMin + 12 * feetPerPx);
      tblTop = nMin + totalTableH + 12 * scaleFactor * feetPerPx;
    } else if (tblPlacement === 'custom') {
      tblLeft = tableOffset.x !== 0 ? fromSvgX(tableOffset.x) : cellMidE - tableWidth / 2;
      tblTop = tableOffset.y !== 0 ? fromSvgY(tableOffset.y) : nMax - 12 * scaleFactor * feetPerPx;
    }

    const tblBottom = tblTop - totalTableH;
    const tblRight = tblLeft + tableWidth;

    // Table outer border
    builder.addRect('SCHEDULE_TABLE', tblLeft, tblBottom, tblRight, tblTop);

    // Title divider line below "PLAN DATA"
    const titleBottomY = tblTop - titleRowH;
    builder.addLine('SCHEDULE_TABLE', tblLeft, titleBottomY, tblRight, titleBottomY);
    // Double line below title per official Ghanaian cadastral drafting format
    builder.addLine(
      'SCHEDULE_TABLE',
      tblLeft,
      titleBottomY - 1.2 * scaleFactor * feetPerPx,
      tblRight,
      titleBottomY - 1.2 * scaleFactor * feetPerPx
    );

    // Column header bottom divider line
    const headerBottomY = titleBottomY - headerRowH;
    builder.addLine('SCHEDULE_TABLE', tblLeft, headerBottomY, tblRight, headerBottomY);

    // Column widths: Proportional 6 columns: 20%, 16%, 16%, 18%, 12%, 18%
    const colW = [
      tableWidth * 0.20, // BEACON FROM
      tableWidth * 0.16, // NORTHINGS (X)
      tableWidth * 0.16, // EASTINGS (Y)
      tableWidth * 0.18, // BEARING DEG. MIN. SEC.
      tableWidth * 0.12, // DISTANCE (FEET)
      tableWidth * 0.18, // BEACON TO
    ];

    const c0 = tblLeft;
    const c1 = c0 + colW[0];
    const c2 = c1 + colW[1];
    const c3 = c2 + colW[2];
    const c4 = c3 + colW[3];
    const c5 = c4 + colW[4];
    const c6 = tblRight;

    // Vertical column divider lines (drawn from titleBottomY down to tblBottom)
    builder.addLine('SCHEDULE_TABLE', c1, tblBottom, c1, titleBottomY);
    builder.addLine('SCHEDULE_TABLE', c2, tblBottom, c2, titleBottomY);
    builder.addLine('SCHEDULE_TABLE', c3, tblBottom, c3, titleBottomY);
    builder.addLine('SCHEDULE_TABLE', c4, tblBottom, c4, titleBottomY);
    builder.addLine('SCHEDULE_TABLE', c5, tblBottom, c5, titleBottomY);

    // Title text: "PLAN DATA" centered
    builder.addText(
      'SCHEDULE_TABLE',
      (tblLeft + tblRight) / 2,
      tblTop - titleRowH / 2,
      'PLAN DATA',
      6.2 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );

    // Column Headers (2 lines centered for crystal-clear readability)
    const line1Y = titleBottomY - headerRowH * 0.35;
    const line2Y = titleBottomY - headerRowH * 0.72;
    const hTextSize = 4.3 * scaleFactor * feetPerPx * effectiveScale;
    const subTextSize = 3.6 * scaleFactor * feetPerPx * effectiveScale;

    // Column 0: BEACON FROM
    builder.addText(
      'SCHEDULE_TABLE',
      (c0 + c1) / 2,
      titleBottomY - headerRowH / 2,
      'BEACON FROM',
      hTextSize,
      'center',
      'middle'
    );

    // Column 1: NORTHINGS (X) / (FEET)
    builder.addText('SCHEDULE_TABLE', (c1 + c2) / 2, line1Y, 'NORTHINGS (X)', hTextSize, 'center', 'middle');
    builder.addText('SCHEDULE_TABLE', (c1 + c2) / 2, line2Y, '(FEET)', subTextSize, 'center', 'middle');

    // Column 2: EASTINGS (Y) / (FEET)
    builder.addText('SCHEDULE_TABLE', (c2 + c3) / 2, line1Y, 'EASTINGS (Y)', hTextSize, 'center', 'middle');
    builder.addText('SCHEDULE_TABLE', (c2 + c3) / 2, line2Y, '(FEET)', subTextSize, 'center', 'middle');

    // Column 3: BEARING / DEG. MIN. (or MIN. SEC.)
    const bearingHeaderSub = bearingFormat.startsWith('dm') ? 'DEG. MIN.' : bearingFormat.startsWith('dms') ? 'MIN. SEC.' : 'DEC. DEG.';
    builder.addText('SCHEDULE_TABLE', (c3 + c4) / 2, line1Y, 'BEARING', hTextSize, 'center', 'middle');
    builder.addText('SCHEDULE_TABLE', (c3 + c4) / 2, line2Y, bearingHeaderSub, subTextSize, 'center', 'middle');

    // Column 4: DISTANCE / (FEET)
    builder.addText('SCHEDULE_TABLE', (c4 + c5) / 2, line1Y, 'DISTANCE', hTextSize, 'center', 'middle');
    builder.addText('SCHEDULE_TABLE', (c4 + c5) / 2, line2Y, '(FEET)', subTextSize, 'center', 'middle');

    // Column 5: BEACON TO
    builder.addText(
      'SCHEDULE_TABLE',
      (c5 + c6) / 2,
      titleBottomY - headerRowH / 2,
      'BEACON TO',
      hTextSize,
      'center',
      'middle'
    );

    // Data Rows
    tableDataRows.forEach((row, rIdx) => {
      const rowTop = headerBottomY - rIdx * rowHeight;
      const rowBottom = rowTop - rowHeight;
      const rowMidY = (rowTop + rowBottom) / 2;
      const cellTextH = 4.0 * scaleFactor * feetPerPx * effectiveScale;

      // Horizontal row divider line
      builder.addLine('SCHEDULE_TABLE', tblLeft, rowBottom, tblRight, rowBottom);

      // Centered cell values
      builder.addText('SCHEDULE_TABLE', (c0 + c1) / 2, rowMidY, row.beaconFrom, cellTextH, 'center', 'middle');
      builder.addText('SCHEDULE_TABLE', (c1 + c2) / 2, rowMidY, row.northingX, cellTextH, 'center', 'middle');
      builder.addText('SCHEDULE_TABLE', (c2 + c3) / 2, rowMidY, row.eastingY, cellTextH, 'center', 'middle');
      builder.addText('SCHEDULE_TABLE', (c3 + c4) / 2, rowMidY, row.bearingFormatted, cellTextH, 'center', 'middle');
      builder.addText('SCHEDULE_TABLE', (c4 + c5) / 2, rowMidY, row.distanceFormatted, cellTextH, 'center', 'middle');
      builder.addText('SCHEDULE_TABLE', (c5 + c6) / 2, rowMidY, row.beaconTo, cellTextH, 'center', 'middle');
    });
  }

  // -------------------------------------------------------------
  // 7. CONDITIONAL GRID LINES & VALUES
  // -------------------------------------------------------------
  if (opts.includeGridLines) {
    // Vertical Grid Lines (Eastings)
    gridInfo.eastings.forEach((e) => {
      builder.addLine('GRID_LINES', e, nMin, e, nMax);
    });
    // Horizontal Grid Lines (Northings)
    gridInfo.northings.forEach((n) => {
      builder.addLine('GRID_LINES', eMin, n, eMax, n);
    });
    // Crosshair intersection ticks
    const crossLen = 6 * scaleFactor * feetPerPx;
    gridInfo.crosshairs.forEach((ch) => {
      builder.addLine('GRID_LINES', ch.easting - crossLen, ch.northing, ch.easting + crossLen, ch.northing);
      builder.addLine('GRID_LINES', ch.easting, ch.northing - crossLen, ch.easting, ch.northing + crossLen);
    });
  }

  if (opts.includeGridLabels) {
    // Grid coordinate text height (Default: 20 by default in v3.3.3)
    const valTextH = config.gridTextHeight !== undefined && config.gridTextHeight > 0
      ? config.gridTextHeight
      : DEFAULT_GRID_TEXT_HEIGHT;
    // Easting labels (Top & Bottom neatline) - Suffix 'E' at the end (e.g. 1,323,000 E)
    gridInfo.eastings.forEach((e) => {
      builder.addText('GRID_LABELS', e, nMax + 6 * feetPerPx, `${e.toLocaleString()} E`, valTextH, 'center', 'bottom');
      builder.addText('GRID_LABELS', e, nMin - 6 * feetPerPx, `${e.toLocaleString()} E`, valTextH, 'center', 'top');
    });
    // Northing labels (Left & Right neatline) - Suffix 'N' at the end (e.g. 400,000 N)
    gridInfo.northings.forEach((n) => {
      builder.addText('GRID_LABELS', eMin - 8 * feetPerPx, n, `${n.toLocaleString()} N`, valTextH, 'right', 'middle');
      builder.addText('GRID_LABELS', eMax + 8 * feetPerPx, n, `${n.toLocaleString()} N`, valTextH, 'left', 'middle');
    });
  }

  // -------------------------------------------------------------
  // 8. DIAGRAM OF SURVEY (Rays to Corners, Closure Tie, Stations & Roads)
  // Included only when control stations toggle is selected (v3.3.3)
  // -------------------------------------------------------------
  if (opts.includeControlPoints && config.controlPoint && (opts.includeDiagramOfSurvey || config.showDiagramOfSurvey)) {
    const cp = config.controlPoint;
    // Rays from control station to each corner beacon with directional arrowheads
    config.beacons.forEach((b) => {
      builder.addLine('DIAGRAM_OF_SURVEY', cp.eastingFt, cp.northingFt, b.eastingFt, b.northingFt, 'CONTINUOUS');

      // Directional open arrowhead at ray midpoint pointing toward beacon (per user diagram)
      const midE = (cp.eastingFt + b.eastingFt) / 2;
      const midN = (cp.northingFt + b.northingFt) / 2;
      const theta = Math.atan2(b.northingFt - cp.northingFt, b.eastingFt - cp.eastingFt);
      const arrowLen = 14 * scaleFactor * feetPerPx;
      const arrowWing = Math.PI / 6; // 30 deg
      builder.addLine(
        'DIAGRAM_OF_SURVEY',
        midE,
        midN,
        midE - arrowLen * Math.cos(theta - arrowWing),
        midN - arrowLen * Math.sin(theta - arrowWing)
      );
      builder.addLine(
        'DIAGRAM_OF_SURVEY',
        midE,
        midN,
        midE - arrowLen * Math.cos(theta + arrowWing),
        midN - arrowLen * Math.sin(theta + arrowWing)
      );
    });

    // Control point station circle & label
    builder.addCircle('DIAGRAM_OF_SURVEY', cp.eastingFt, cp.northingFt, 6 * scaleFactor * feetPerPx);
    builder.addText(
      'DIAGRAM_OF_SURVEY',
      cp.eastingFt,
      cp.northingFt + 10 * scaleFactor * feetPerPx,
      cp.name,
      5.5 * scaleFactor * feetPerPx,
      'center',
      'bottom'
    );

    // Closure check station & double arrow tie ray
    if (opts.includeControlPoints && config.closurePoint) {
      const cl = config.closurePoint;
      builder.addLine('DIAGRAM_OF_SURVEY', cp.eastingFt, cp.northingFt, cl.eastingFt, cl.northingFt, 'CONTINUOUS');
      builder.addCircle('DIAGRAM_OF_SURVEY', cl.eastingFt, cl.northingFt, 6 * scaleFactor * feetPerPx);
      builder.addText(
        'DIAGRAM_OF_SURVEY',
        cl.eastingFt,
        cl.northingFt + 10 * scaleFactor * feetPerPx,
        cl.name,
        5.5 * scaleFactor * feetPerPx,
        'center',
        'bottom'
      );
    }

    // Statutory requirement: The Diagram of Survey should always have "NOT DRAWN TO SCALE" at the bottom (v3.3.4)
    const diagMidE = (eMin + eMax) / 2;
    const diagBottomN = nMin - 24 * scaleFactor * feetPerPx;
    builder.addText(
      'DIAGRAM_OF_SURVEY',
      diagMidE,
      diagBottomN,
      'NOT DRAWN TO SCALE',
      7.0 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
  }

  // Fallback bounding box (used only if no entities were recorded)
  const fallbackMin: [number, number] = [sheetLeft - 50, sheetBottom - 50];
  const fallbackMax: [number, number] = [sheetRight + 50, sheetTop + 50];

  return { builder, fallbackMin, fallbackMax };
}

/**
 * Generates an AutoCAD ASCII DXF (Release 12 / 2000 AC1009) string for a Cadastral Plan.
 * Universally opens in AutoCAD, Civil 3D, QGIS, ArcGIS, LibreCAD, and BricsCAD.
 */
export function exportCadastralPlanToDXF(
  config: CadastralPlanConfig,
  areaStats?: CadastralAreaStats,
  boundarySchedule?: CadastralBoundaryScheduleRow[],
  options?: CadastralDxfExportOptions
): string {
  const { builder, fallbackMin, fallbackMax } = buildCadastralPlanDxfBuilder(
    config,
    areaStats,
    boundarySchedule,
    { ...options, format: 'dxf' }
  );
  return builder.toDxfString(fallbackMin, fallbackMax);
}

/**
 * Generates a genuine AutoCAD binary DWG (Release 2018-2026 AC1032) Uint8Array buffer.
 * Native binary drawing format for AutoCAD with zero conversion warnings or invalid file errors.
 */
export function exportCadastralPlanToDWGBuffer(
  config: CadastralPlanConfig,
  areaStats?: CadastralAreaStats,
  boundarySchedule?: CadastralBoundaryScheduleRow[],
  options?: CadastralDxfExportOptions
): Uint8Array {
  const { builder } = buildCadastralPlanDxfBuilder(
    config,
    areaStats,
    boundarySchedule,
    { ...options, format: 'dwg' }
  );
  return builder.toDwgBuffer();
}

/**
 * Downloads the Cadastral Plan as a standard AutoCAD ASCII DXF file
 * containing the chosen layers without distant control points by default.
 */
export function downloadCadastralDXF(
  config: CadastralPlanConfig,
  areaStats?: CadastralAreaStats,
  boundarySchedule?: CadastralBoundaryScheduleRow[],
  customFilename?: string,
  options?: CadastralDxfExportOptions
): string {
  const dxfContent = exportCadastralPlanToDXF(config, areaStats, boundarySchedule, {
    ...options,
    format: 'dxf',
  });
  const blob = new Blob([dxfContent], { type: 'application/dxf;charset=utf-8' });
  const filename =
    customFilename ||
    `Cadastral_Plan_${(config.locality || 'Site').replace(/[^a-zA-Z0-9_-]/g, '_')}_EPSG2136.dxf`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return filename;
}

/**
 * Downloads the Cadastral Plan as a genuine AutoCAD binary DWG (AC1032) drawing.
 * Opens directly in AutoCAD, Civil 3D, TrueView, MicroStation, and mobile CAD viewers
 * without "invalid file" errors.
 */
export function downloadCadastralDWG(
  config: CadastralPlanConfig,
  areaStats?: CadastralAreaStats,
  boundarySchedule?: CadastralBoundaryScheduleRow[],
  customFilename?: string,
  options?: CadastralDxfExportOptions
): string {
  try {
    const dwgBuffer = exportCadastralPlanToDWGBuffer(config, areaStats, boundarySchedule, options);
    const blob = new Blob([dwgBuffer], { type: 'application/x-acad' });
    const defaultBase = `Cadastral_Plan_${(config.locality || 'Site').replace(/[^a-zA-Z0-9_-]/g, '_')}_AutoCAD_Layout`;
    const filename = customFilename || `${defaultBase}.dwg`;

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    return filename;
  } catch (err) {
    console.warn('Native DWG binary generation encountered an issue, falling back to DXF exchange format:', err);
    return downloadCadastralDXF(config, areaStats, boundarySchedule, customFilename?.replace(/\.dwg$/i, '.dxf'), options);
  }
}
