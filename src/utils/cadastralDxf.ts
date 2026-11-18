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
  CadastralGridLineStyle,
  calculateBearingAndDistance,
  getGridLinesForPaperSize,
  getLayoutDimensionsForGrid,
  getMapBoxDimensionsForPaper,
  getPaperDimensions,
  computeCadastralCanvasLayout,
  computeAllRoadGeometries,
  computeTrimmedSegments1D,
  DEFAULT_LAYOUT_LENGTH_FT,
  DEFAULT_LAYOUT_WIDTH_FT,
  DEFAULT_GRID_TEXT_HEIGHT,
  DEFAULT_CORNER_TEXT_HEIGHT,
  DEFAULT_REFERENCE_MERIDIAN,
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
  MText as AcadMText,
  Layer as AcadLayer,
  Color as AcadColor,
  LineType as AcadLineType,
  LineTypeSegment as AcadLineTypeSegment,
  TextStyle as AcadTextStyle,
  XYZ,
  XY,
  TextHorizontalAlignment,
  TextVerticalAlignmentType,
  AttachmentPointType,
  DrawingDirectionType,
  UnitsType,
  MeasurementUnits,
} from '@node-projects/acad-ts';
import {
  serializeCadDocumentToAutoCadDxf,
  ensureAcadClassNamesNormalized,
} from './autocadDxfSerializer';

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
  northArrowPlacement?: CadNorthArrowPlacement; // Placement of vector north arrow (default: 'left')
  tableTextHeight?: number;                     // Plan Data Table text height in DXF units/ft (default: 10)
  gridLineStyle?: CadastralGridLineStyle;       // 'border_trimmed' (Lands Commission recommended) | 'edge_ticks' (classic)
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
      styleName?: string;
      rectangleWidth?: number;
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
  { name: 'PLAN_DATA_TABLE', color: 7, linetype: 'CONTINUOUS' }, // White plan data table
  { name: 'CERTIFICATE_FOOTER', color: 7, linetype: 'CONTINUOUS' }, // White surveyor footer (v3.2.5: updated from yellow to white)
  { name: 'GRID_NEATLINE', color: 8, linetype: 'CONTINUOUS' }, // Grey inner neatline
  { name: 'GRID_LINES', color: 8, linetype: 'CONTINUOUS' }, // Grey grid lines
  { name: 'GRID_LABELS', color: 7, linetype: 'CONTINUOUS' }, // White coordinate numbers
  { name: 'PARCEL_AREA', color: 5, linetype: 'CONTINUOUS' }, // Blue area text
  { name: 'DIAGRAM_OF_SURVEY', color: 2, linetype: 'CONTINUOUS' }, // Yellow Diagram of Survey
];

export class DxfBuilder {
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
    rotationDeg: number = 0,
    styleName: string = 'Standard',
    rectangleWidth?: number
  ) {
    if (!text || text.trim() === '') return;

    this.recordCoord(x, y);
    const cleanText = text.replace(/Â°/g, '°');
    this.structured.push({
      kind: 'text',
      layer,
      x,
      y,
      text: cleanText,
      height,
      halign,
      valign,
      rotationDeg,
      styleName,
      rectangleWidth,
    });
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

  private buildCadDocument(
    version: ACadVersion,
    useMText: boolean,
    fallbackExtMin?: [number, number],
    fallbackExtMax?: [number, number]
  ): CadDocument {
    ensureAcadClassNamesNormalized();
    const doc = new CadDocument();
    doc.header.version = version;
    doc.header.showModelSpace = true; // Open directly in Model Space with drawing visible
    doc.header.tileModeEnabled = true; // TILEMODE = 1 (Model Space active)
    doc.header.insUnits = UnitsType.Feet; // 2 = Feet (Survey Feet)
    doc.header.measurementUnits = MeasurementUnits.English; // Imperial / Survey Feet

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

    // Frame the active viewport so drawing opens directly centered and zoomed to fit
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

    // Configure Text Styles (Standard & LABELS mapped to Arial TrueType)
    const stdStyle = doc.textStyles.tryGetValue('Standard') || Array.from(doc.textStyles)[0];
    if (stdStyle) {
      stdStyle.filename = 'arial.ttf';
    }
    let labelsStyle = doc.textStyles.tryGetValue('LABELS');
    if (!labelsStyle) {
      labelsStyle = new AcadTextStyle('LABELS');
      labelsStyle.filename = 'arial.ttf';
      doc.textStyles.add(labelsStyle);
    }

    // Register DASHED linetype
    let dashedLinetype = doc.lineTypes.tryGetValue('DASHED');
    if (!dashedLinetype) {
      dashedLinetype = new AcadLineType('DASHED');
      dashedLinetype.description = 'Dashed __ __ __';
      const segDash = new AcadLineTypeSegment();
      segDash.length = 15.0;
      const segGap = new AcadLineTypeSegment();
      segGap.length = -5.0;
      dashedLinetype.addSegment(segDash);
      dashedLinetype.addSegment(segGap);
      doc.lineTypes.add(dashedLinetype);
    }

    const layerMap = new Map<string, AcadLayer>();
    for (const lyrDef of CAD_EXPORT_LAYERS) {
      if (lyrDef.name === '0') {
        const lyr0 = doc.layers.tryGetValue('0');
        if (lyr0) {
          lyr0.color = new AcadColor(lyrDef.color);
          layerMap.set('0', lyr0);
        }
        continue;
      }
      const lyr = new AcadLayer();
      lyr.name = lyrDef.name;
      lyr.color = new AcadColor(lyrDef.color);
      if (lyrDef.linetype === 'DASHED' && dashedLinetype) {
        lyr.lineType = dashedLinetype;
      }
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
        if (item.linetype === 'DASHED' && dashedLinetype) {
          line.lineType = dashedLinetype;
        }
        if (lyr) line.layer = lyr;
        doc.modelSpace.entities.add(line);
      } else if (item.kind === 'circle') {
        const circ = new AcadCircle();
        circ.center = new XYZ(item.cx, item.cy, 0);
        circ.radius = Math.max(0.1, item.radius);
        if (lyr) circ.layer = lyr;
        doc.modelSpace.entities.add(circ);
      } else if (item.kind === 'text') {
        if (useMText) {
          const dxfText = item.text
            .replace(/Â°/g, '%%d')
            .replace(/°/g, '%%d')
            .replace(/\r?\n/g, '\\P');
          const mtext = new AcadMText(dxfText);
          mtext.insertPoint = new XYZ(item.x, item.y, 0);
          mtext.height = Math.max(0.2, item.height);
          mtext.drawingDirection = DrawingDirectionType.LeftToRight;
          // Always set rotation so alignmentPoint (direction vector 11/21/31) is valid non-zero unit vector
          mtext.rotation = ((item.rotationDeg % 360) * Math.PI) / 180;

          if (item.valign === 'top') {
            mtext.attachmentPoint =
              item.halign === 'center'
                ? AttachmentPointType.TopCenter
                : item.halign === 'right'
                ? AttachmentPointType.TopRight
                : AttachmentPointType.TopLeft;
          } else if (item.valign === 'middle') {
            mtext.attachmentPoint =
              item.halign === 'center'
                ? AttachmentPointType.MiddleCenter
                : item.halign === 'right'
                ? AttachmentPointType.MiddleRight
                : AttachmentPointType.MiddleLeft;
          } else {
            mtext.attachmentPoint =
              item.halign === 'center'
                ? AttachmentPointType.BottomCenter
                : item.halign === 'right'
                ? AttachmentPointType.BottomRight
                : AttachmentPointType.BottomLeft;
          }

          if (item.rectangleWidth && item.rectangleWidth > 0) {
            mtext.rectangleWidth = item.rectangleWidth;
          }

          if (item.styleName?.toUpperCase() === 'LABELS' && labelsStyle) {
            mtext.style = labelsStyle;
          } else if (stdStyle) {
            mtext.style = stdStyle;
          }
          if (lyr) mtext.layer = lyr;
          doc.modelSpace.entities.add(mtext);
        } else {
          const textLines = item.text.split(/\r?\n/);
          const lineStep = Math.max(0.5, item.height) * 1.38;
          const totalH = (textLines.length - 1) * lineStep;
          textLines.forEach((lineVal, lIdx) => {
            if (!lineVal) return;
            const yOffset =
              item.valign === 'top'
                ? -lIdx * lineStep
                : item.valign === 'bottom' || item.valign === 'baseline'
                ? (textLines.length - 1 - lIdx) * lineStep
                : totalH / 2 - lIdx * lineStep;

            const txt = new AcadText();
            txt.insertPoint = new XYZ(item.x, item.y + yOffset, 0);
            txt.alignmentPoint = new XYZ(item.x, item.y + yOffset, 0);
            txt.value = lineVal;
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
          });
        }
      }
    }

    return doc;
  }

  toDxfString(fallbackExtMin?: [number, number], fallbackExtMax?: [number, number]): string {
    // Use AC1015 (AutoCAD 2000) with strict AutoCAD header/table/object normalization
    const doc = this.buildCadDocument(ACadVersion.AC1015, true, fallbackExtMin, fallbackExtMax);
    const minX = Number.isFinite(this.minX) ? this.minX - 20 : (fallbackExtMin ? fallbackExtMin[0] : 0);
    const minY = Number.isFinite(this.minY) ? this.minY - 20 : (fallbackExtMin ? fallbackExtMin[1] : 0);
    const maxX = Number.isFinite(this.maxX) ? this.maxX + 20 : (fallbackExtMax ? fallbackExtMax[0] : 1000);
    const maxY = Number.isFinite(this.maxY) ? this.maxY + 20 : (fallbackExtMax ? fallbackExtMax[1] : 1000);
    return serializeCadDocumentToAutoCadDxf(doc, { minX, minY, maxX, maxY });
  }

  toDwgBuffer(): Uint8Array {
    ensureAcadClassNamesNormalized();
    const doc = this.buildCadDocument(ACadVersion.AC1032, false);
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
    includeGridLines: options?.includeGridLines ?? (config.showGridLines !== false),
    includeGridLabels: options?.includeGridLabels ?? (config.showGridValues !== false),
    includeControlPoints: options?.includeControlPoints ?? false, // False by default
    includeDiagramOfSurvey: options?.includeDiagramOfSurvey ?? (options?.includeControlPoints ?? false),
    format: options?.format ?? 'dxf',
    tablePlacement: options?.tablePlacement ?? 'top',
    northArrowPlacement: options?.northArrowPlacement ?? 'left',
    tableTextHeight:
      options?.tableTextHeight !== undefined && options.tableTextHeight > 0
        ? options.tableTextHeight
        : config.tableTextHeight !== undefined && config.tableTextHeight > 0
        ? config.tableTextHeight
        : 10,
    gridLineStyle: options?.gridLineStyle ?? config.gridLineStyle ?? 'border_trimmed',
  };

  const gridStyle: CadastralGridLineStyle = opts.gridLineStyle;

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

  // Master sheet extents scale automatically from the A4 base (2,253 ft × 1,534 ft)
  // according to paper type and Easting/Northing grid cell counts:
  //   A4 (1×1) = 1× (2,253 × 1,534 ft), A3 (2×2) = 2×, A2 (3×3) = 3×, A1 (5×5) = 5×, A0 (7×7) = 7×
  // Users can still override layoutLengthFt / layoutWidthFt in Settings.
  const autoLayout = getLayoutDimensionsForGrid(
    config.paperSize,
    gridInfo.totalCellsX,
    gridInfo.totalCellsY,
    config.orientation || 'portrait'
  );
  const layoutLengthFt = config.layoutLengthFt !== undefined && config.layoutLengthFt > 0
    ? config.layoutLengthFt
    : autoLayout.layoutLengthFt;
  const layoutWidthFt = config.layoutWidthFt !== undefined && config.layoutWidthFt > 0
    ? config.layoutWidthFt
    : autoLayout.layoutWidthFt;

  const isLandscape = config.orientation === 'landscape';
  const sheetWidthFt = isLandscape ? layoutLengthFt : layoutWidthFt;
  const sheetHeightFt = isLandscape ? layoutWidthFt : layoutLengthFt;

  // Base A4 unit scale (1000 / 515 ≈ 1.9417 ft/px on A4).
  // Sheet-level elements (margins, header, footer, north arrow, grid-to-border distances)
  // scale linearly with layout dimensions relative to A4 (1×, 2×, 3×, 5×, 7×).
  const a4BaseUnitFt = 1000 / 515;
  const baseWidthA4 = isLandscape ? DEFAULT_LAYOUT_LENGTH_FT : DEFAULT_LAYOUT_WIDTH_FT;
  const baseHeightA4 = isLandscape ? DEFAULT_LAYOUT_WIDTH_FT : DEFAULT_LAYOUT_LENGTH_FT;
  const layoutScale = Math.max(0.5, Math.min(sheetWidthFt / baseWidthA4, sheetHeightFt / baseHeightA4));
  const sheetUnitFt = a4BaseUnitFt * layoutScale;
  const mapUnitFt = a4BaseUnitFt * Math.max(0.5, (config.gridInterval || 1000) / 1000);

  // Center sheet around the map neatline
  const neatlineCenterE = (eMin + eMax) / 2;
  const neatlineCenterN = (nMin + nMax) / 2;

  const sheetLeft = neatlineCenterE - sheetWidthFt / 2;
  const sheetRight = neatlineCenterE + sheetWidthFt / 2;
  const sheetBottom = neatlineCenterN - sheetHeightFt / 2;
  const sheetTop = neatlineCenterN + sheetHeightFt / 2;

  const marginFt = 16 * sheetUnitFt;

  const headerTop = sheetTop - marginFt;
  const headerHeight = 150 * sheetUnitFt;
  const headerBottom = headerTop - headerHeight;
  const headerWidth = sheetRight - sheetLeft - 2 * marginFt;
  const headerLeft = sheetLeft + marginFt;
  const headerRight = sheetRight - marginFt;
  const headerCenterX = (headerLeft + headerRight) / 2;

  const footerBottom = sheetBottom + marginFt;
  const footerHeight = 140 * sheetUnitFt;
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

    const titleDividerY = headerTop - 95 * sheetUnitFt;
    builder.addLine('HEADER_TITLE', headerLeft, titleDividerY, headerRight, titleDividerY);

    // Main Title: "PLAN OF LAND"
    builder.addText(
      'HEADER_TITLE',
      headerCenterX,
      headerTop - 25 * sheetUnitFt,
      config.title || 'PLAN OF LAND',
      18 * sheetUnitFt,
      'center',
      'middle'
    );

    // Client Name
    builder.addText(
      'HEADER_TITLE',
      headerCenterX,
      headerTop - 48 * sheetUnitFt,
      `FOR: ${(config.clientNames || '').toUpperCase()}`,
      11 * sheetUnitFt,
      'center',
      'middle'
    );

    // Legend Description
    builder.addText(
      'HEADER_TITLE',
      headerCenterX,
      headerTop - 66 * sheetUnitFt,
      `- ${config.legendDescription || 'Shewn Edged Pink'} -`,
      9 * sheetUnitFt,
      'center',
      'middle'
    );

    // Scale & Computed Area Bar
    const scaleBarY = headerTop - 83 * sheetUnitFt;
    const computedAreaText = areaStats
      ? `Area = ${areaStats.acres.toFixed(2)} Acres Or ${areaStats.hectares.toFixed(2)} Hectares`
      : `Scale 1 : ${(config.scaleRatio || 2500).toLocaleString()}`;

    builder.addText(
      'HEADER_TITLE',
      headerLeft + 20 * sheetUnitFt,
      scaleBarY,
      config.scaleText || `Scale 1 : ${(config.scaleRatio || 2500).toLocaleString()}`,
      8.5 * sheetUnitFt,
      'left',
      'middle'
    );

    builder.addText(
      'HEADER_TITLE',
      headerRight - 20 * sheetUnitFt,
      scaleBarY,
      computedAreaText,
      8.5 * sheetUnitFt,
      'right',
      'middle'
    );

    // 3-Column Locality / District / Region Grid
    const col1X = headerLeft + headerWidth / 3;
    const col2X = headerLeft + (2 * headerWidth) / 3;
    builder.addLine('HEADER_TITLE', col1X, headerBottom, col1X, titleDividerY);
    builder.addLine('HEADER_TITLE', col2X, headerBottom, col2X, titleDividerY);

    const locLabelY = titleDividerY - 16 * sheetUnitFt;
    const locValY = titleDividerY - 36 * sheetUnitFt;

    // Column 1: Locality
    builder.addText(
      'HEADER_TITLE',
      headerLeft + headerWidth / 6,
      locLabelY,
      'LOCALITY',
      7.5 * sheetUnitFt,
      'center',
      'middle'
    );
    builder.addText(
      'HEADER_TITLE',
      headerLeft + headerWidth / 6,
      locValY,
      (config.locality || '').toUpperCase(),
      10 * sheetUnitFt,
      'center',
      'middle'
    );

    // Column 2: District
    builder.addText(
      'HEADER_TITLE',
      headerCenterX,
      locLabelY,
      'DISTRICT',
      7.5 * sheetUnitFt,
      'center',
      'middle'
    );
    builder.addText(
      'HEADER_TITLE',
      headerCenterX,
      locValY,
      (config.district || '').toUpperCase(),
      10 * sheetUnitFt,
      'center',
      'middle'
    );

    // Column 3: Region
    builder.addText(
      'HEADER_TITLE',
      headerRight - headerWidth / 6,
      locLabelY,
      'REGION',
      7.5 * sheetUnitFt,
      'center',
      'middle'
    );
    builder.addText(
      'HEADER_TITLE',
      headerRight - headerWidth / 6,
      locValY,
      (config.region || '').toUpperCase(),
      10 * sheetUnitFt,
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
      footerLeft + 12 * sheetUnitFt,
      footerTop + 8 * sheetUnitFt,
      config.footnoteText || 'NB: COORDINATES ARE BASED ON NEW CORS',
      6.0 * sheetUnitFt,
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
    const col1Margin = 14 * sheetUnitFt;

    // Use crisp font size scaled to sheet dimensions
    const decFontSize = 5.2 * sheetUnitFt;
    const lineSpacing = 11.0 * sheetUnitFt;
    const textStartY = footerTop - 18 * sheetUnitFt;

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
    const bottomBaselineY = footerBottom + 16 * sheetUnitFt;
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
      6.2 * sheetUnitFt,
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
      bottomBaselineY + 16 * sheetUnitFt,
      signDottedLine,
      6.2 * sheetUnitFt,
      'center',
      'middle'
    );

    builder.addText(
      'CERTIFICATE_FOOTER',
      sigBlockCenterX,
      bottomBaselineY,
      fullLicText,
      6.2 * sheetUnitFt,
      'center',
      'middle'
    );

    // Footer Column 2: APPROVED SEAL (Empty stamping box with heading)
    const f2CenterX = (fCol1Right + fCol2Right) / 2;
    builder.addText(
      'CERTIFICATE_FOOTER',
      f2CenterX,
      footerTop - 18 * sheetUnitFt,
      config.approvedSealTitle || 'APPROVED SEAL',
      8.5 * sheetUnitFt,
      'center',
      'middle'
    );
    builder.addLine(
      'CERTIFICATE_FOOTER',
      fCol1Right,
      footerTop - 28 * sheetUnitFt,
      fCol2Right,
      footerTop - 28 * sheetUnitFt
    );

    // Footer Column 3: APPROVED BY
    // .......................................
    // Regional Surveyor, GAR
    // For Director of Surveys
    const f3CenterX = (fCol2Right + footerRight) / 2;
    builder.addText(
      'CERTIFICATE_FOOTER',
      f3CenterX,
      footerTop - 18 * sheetUnitFt,
      config.approvedHeaderText || 'APPROVED BY',
      8.5 * sheetUnitFt,
      'center',
      'middle'
    );
    builder.addLine(
      'CERTIFICATE_FOOTER',
      fCol2Right,
      footerTop - 28 * sheetUnitFt,
      footerRight,
      footerTop - 28 * sheetUnitFt
    );

    // Signature dotted line: .......................................
    const regSignLine = config.regionalSignLine || '.......................................';
    builder.addText(
      'CERTIFICATE_FOOTER',
      f3CenterX,
      footerTop - 56 * sheetUnitFt,
      regSignLine,
      6.0 * sheetUnitFt,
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
      footerTop - 76 * sheetUnitFt,
      regionalSurveyorLine,
      6.2 * sheetUnitFt,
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
      footerTop - 96 * sheetUnitFt,
      forDirectorTitle,
      6.0 * sheetUnitFt,
      'center',
      'middle'
    );
  }

  // -------------------------------------------------------------
  // 4. MAP NEATLINE & PLOT BOUNDARY (in Ghana Grid EPSG:2136)
  // -------------------------------------------------------------
  if ((opts.includeParcelBoundary || opts.includeLayoutBorder) && (gridStyle !== 'border_trimmed' || !opts.includeGridLines)) {
    builder.addRect('GRID_NEATLINE', eMin, nMin, eMax, nMax);
  }

  // Plot Boundary Polyline
  if (opts.includeParcelBoundary && beacons.length >= 2) {
    const boundaryPoints: [number, number][] = beacons.map((b) => [b.eastingFt, b.northingFt]);
    builder.addPolyline('PARCEL_BOUNDARY', boundaryPoints, true);
  }

  // Survey Beacons (Markers, Circles, Text Labels)
  const beaconRadius = Math.max(2.5, 3.5 * mapUnitFt);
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
      const offsetX = (b.offsetX || 8) * mapUnitFt;
      const offsetY = (b.offsetY || 8) * mapUnitFt;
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

      const { bearingFormatted, distanceFt } = calculateBearingAndDistance(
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
      const offsetDist = 8 * mapUnitFt;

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
        5.5 * mapUnitFt,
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
          5.5 * mapUnitFt,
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
            tie.eastingY + 8 * mapUnitFt,
            tie.northingX + 8 * mapUnitFt,
            tie.beaconFrom,
            7.0 * mapUnitFt,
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
            5.5 * mapUnitFt,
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
        cp.eastingFt + 8 * mapUnitFt,
        cp.northingFt + 8 * mapUnitFt,
        cp.name,
        7.0 * mapUnitFt,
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
        5.5 * mapUnitFt,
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
    // Center horizontally in the gap between inner sheet margin neatline and grid neatline
    const leftGap = eMin - headerLeft;
    const rightGap = headerRight - eMax;
    const hasMiddleTruncatedN = (gridInfo.truncatedNorthings?.length ?? 0) > 0;
    const naLeftX =
      gridStyle === 'border_trimmed' && leftGap > 40 * sheetUnitFt
        ? Math.max(headerLeft + 46 * sheetUnitFt, eMin - leftGap * 0.68)
        : leftGap > 20 * sheetUnitFt
        ? eMin - leftGap / 2
        : eMin - 55 * sheetUnitFt;
    const naRightX = rightGap > 20 * sheetUnitFt ? eMax + rightGap / 2 : eMax + 55 * sheetUnitFt;

    let naX = naLeftX;
    let naY =
      gridStyle === 'border_trimmed' && hasMiddleTruncatedN
        ? nMin + (nMax - nMin) * 0.72
        : (nMin + nMax) / 2;

    if (config.northArrowPosition && (config.northArrowPosition.x !== 0 || config.northArrowPosition.y !== 0)) {
      // 1:1 mapping from canvas pixel coordinates to DXF/DWG ground survey coordinates
      naX = fromSvgX(config.northArrowPosition.x);
      naY = fromSvgY(config.northArrowPosition.y + 25 * scaleFactor);
    } else if (naPlacement === 'top_left') {
      naX = naLeftX;
      naY = nMax - 60 * sheetUnitFt;
    } else if (naPlacement === 'top_right') {
      naX = naRightX;
      naY = nMax - 60 * sheetUnitFt;
    } else if (naPlacement === 'bottom_right') {
      naX = naRightX;
      naY = nMin + 70 * sheetUnitFt;
    } else if (naPlacement === 'bottom_left') {
      naX = naLeftX;
      naY = nMin + 70 * sheetUnitFt;
    }

    const naSize = 40 * sheetUnitFt;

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
      naY + naSize / 2 + 8 * sheetUnitFt,
      'N',
      10 * sheetUnitFt,
      'center',
      'bottom'
    );

    // Reference Meridian text under North Arrow
    const meridianText = (config.referenceMeridian || DEFAULT_REFERENCE_MERIDIAN).trim();
    if (meridianText) {
      const merLines = meridianText.split('\n');
      merLines.forEach((mLine, mIdx) => {
        builder.addText(
          'NORTH_ARROW',
          naX,
          naY - naSize / 2 - (10 + mIdx * 10) * sheetUnitFt,
          mLine.replace('°', '%%d'),
          4.5 * sheetUnitFt,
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
            bearingFormatted: formatBearingCustom(tl.bearingDeg, tl.bearingMin, tl.bearingSec, bearingFormat, bearingDecimals),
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
    // Plan Data Table text height: 10 by default in DXF export, configurable via Export Dialog
    const tableTextH = opts.tableTextHeight > 0 ? opts.tableTextHeight : 10;
    const cellTextH = tableTextH;
    const titleTextH = Math.max(cellTextH * 1.25, 11);
    const headerTextH = cellTextH;
    const subHeaderTextH = Math.max(4, cellTextH * 0.85);

    const interval = config.gridInterval || 1000;
    const gridOffsetFt = 20; // 20 ft offset from left & right grid lines
    // Strict 960 ft width within a 1,000 ft grid (20 ft inset on left and right)
    const tableWidth = Math.max(240, Math.min(960, interval - gridOffsetFt * 2));

    // Estimate rendered Arial TrueType width in DXF ground units
    const estimateCadTextW = (text: string, height: number): number => {
      if (!text || height <= 0) return 0;
      const normalized = text.replace(/%%[dpcDPC]/g, '°');
      let units = 0;
      for (const ch of normalized) {
        if (" .,:;'iIl|".includes(ch)) units += 0.36;
        else if ('-()°/1'.includes(ch)) units += 0.46;
        else if ('023456789'.includes(ch)) units += 0.58;
        else if ('MWmw@%#&'.includes(ch)) units += 0.90;
        else if (ch >= 'A' && ch <= 'Z') units += 0.72;
        else units += 0.58;
      }
      return units * height * 1.08;
    };

    const wrapCadText = (text: string, maxW: number, height: number): string[] => {
      if (!text || !text.trim()) return [''];
      const safeMaxW = Math.max(height * 1.2, maxW);
      const out: string[] = [];

      const pushToken = (tok: string) => {
        if (estimateCadTextW(tok, height) <= safeMaxW) {
          out.push(tok);
          return;
        }
        let cur = '';
        for (const ch of tok) {
          const next = cur + ch;
          if (cur.length > 0 && estimateCadTextW(next, height) > safeMaxW) {
            out.push(cur);
            cur = ch;
          } else {
            cur = next;
          }
        }
        if (cur) out.push(cur);
      };

      for (const para of text.split(/\r?\n/)) {
        const trimmed = para.trim();
        if (!trimmed) continue;
        let line = '';
        for (const word of trimmed.split(/\s+/)) {
          const candidate = line ? `${line} ${word}` : word;
          if (line && estimateCadTextW(candidate, height) > safeMaxW) {
            out.push(line);
            if (estimateCadTextW(word, height) > safeMaxW) {
              pushToken(word);
              line = '';
            } else {
              line = word;
            }
          } else if (!line && estimateCadTextW(word, height) > safeMaxW) {
            pushToken(word);
            line = '';
          } else {
            line = candidate;
          }
        }
        if (line) out.push(line);
      }
      return out.length > 0 ? out : [''];
    };

    const bearingHeaderSub = bearingFormat.startsWith('dm')
      ? 'DEG. MIN.'
      : bearingFormat.startsWith('dms')
      ? 'MIN. SEC.'
      : 'DEC. DEG.';

    const colSpecs: Array<{ main: string; sub: string; minBias: number }> = [
      { main: 'BEACON FROM', sub: '', minBias: 1.05 },
      { main: 'NORTHINGS (X)', sub: '(FEET)', minBias: 1.0 },
      { main: 'EASTINGS (Y)', sub: '(FEET)', minBias: 1.0 },
      { main: 'BEARING', sub: bearingHeaderSub, minBias: 1.0 },
      { main: 'DISTANCE', sub: '(FEET)', minBias: 0.9 },
      { main: 'BEACON TO', sub: '', minBias: 1.05 },
    ];

    const cellPadX = Math.max(6, cellTextH * 0.65);
    const padX2 = cellPadX * 2;

    // Measure natural and minimum widths per column based on header + cell values + text height
    const idealW = [0, 0, 0, 0, 0, 0];
    const minWordW = [0, 0, 0, 0, 0, 0];

    colSpecs.forEach((spec, j) => {
      const mainSingle = estimateCadTextW(spec.main, headerTextH);
      const subSingle = spec.sub ? estimateCadTextW(spec.sub, subHeaderTextH) : 0;
      const mainWords = spec.main.split(/\s+/).map((w) => estimateCadTextW(w, headerTextH));
      const subWords = spec.sub ? spec.sub.split(/\s+/).map((w) => estimateCadTextW(w, subHeaderTextH)) : [0];
      idealW[j] = Math.max(mainSingle, subSingle);
      minWordW[j] = Math.max(...mainWords, ...subWords);
    });

    tableDataRows.forEach((row) => {
      const vals = [
        row.beaconFrom,
        row.northingX,
        row.eastingY,
        row.bearingFormatted,
        row.distanceFormatted,
        row.beaconTo,
      ];
      vals.forEach((val, j) => {
        const w = estimateCadTextW(val, cellTextH);
        if (w > idealW[j]) idealW[j] = w;
        // For numeric columns (1..4), prefer not wrapping numbers mid-value unless needed
        const words = j >= 1 && j <= 4 ? [val] : val.split(/\s+/);
        words.forEach((word) => {
          const ww = estimateCadTextW(word, cellTextH);
          if (ww > minWordW[j]) minWordW[j] = ww;
        });
      });
    });

    const desiredColW = idealW.map((w, j) => Math.max(58, (w + padX2) * colSpecs[j].minBias));
    const floorColW = minWordW.map((w) => Math.max(52, w + padX2));
    const totalDesiredW = desiredColW.reduce((s, w) => s + w, 0);

    let colW: number[];
    if (totalDesiredW <= tableWidth) {
      // Everything fits on single lines: distribute extra space evenly/proportionally to reach 960 ft
      const surplus = tableWidth - totalDesiredW;
      colW = desiredColW.map((w) => w + surplus * (w / totalDesiredW));
    } else {
      // Scale to exact 960 ft while protecting word minimums and capping single-column outliers so wrapping happens cleanly
      const floorSum = floorColW.reduce((s, w) => s + w, 0);
      if (floorSum >= tableWidth) {
        colW = floorColW.map((w) => (w / floorSum) * tableWidth);
      } else {
        const remaining = tableWidth - floorSum;
        const maxExtraCap = tableWidth * 0.24;
        const extras = desiredColW.map((w, j) => Math.min(maxExtraCap, Math.max(0, w - floorColW[j])));
        const extraSum = extras.reduce((s, w) => s + w, 0);
        colW = floorColW.map((fw, j) =>
          extraSum > 0 ? fw + remaining * (extras[j] / extraSum) : fw + remaining / 6
        );
      }
    }

    // Ensure exact sum === tableWidth
    const colSumExceptLast = colW.slice(0, 5).reduce((s, w) => s + w, 0);
    colW[5] = tableWidth - colSumExceptLast;

    // Auto-wrap headers and data cells inside each column's inner width
    const innerColW = colW.map((w) => Math.max(cellTextH * 1.4, w - padX2));
    const headerLineAdvance = headerTextH * 1.32;
    const subHeaderLineAdvance = subHeaderTextH * 1.3;
    const headerSubGap = Math.max(2, cellTextH * 0.25);

    const wrappedHeaders = colSpecs.map((spec, j) => {
      const mainLines = wrapCadText(spec.main, innerColW[j], headerTextH);
      const subLines = spec.sub ? wrapCadText(spec.sub, innerColW[j], subHeaderTextH) : [];
      const mainH = mainLines.length * headerLineAdvance;
      const subH = subLines.length > 0 ? headerSubGap + subLines.length * subHeaderLineAdvance : 0;
      return { mainLines, subLines, mainH, subH, totalH: mainH + subH };
    });

    const maxHeaderBlockH = Math.max(...wrappedHeaders.map((h) => h.totalH));
    const headerPadY = Math.max(6, cellTextH * 0.8);
    const headerRowH = Math.max(headerTextH * 2.5, maxHeaderBlockH + headerPadY);
    const titlePadY = Math.max(6, cellTextH * 0.7);
    const titleRowH = Math.max(titleTextH * 1.8 + titlePadY, cellTextH * 2.4);

    const dataLineAdvance = cellTextH * 1.38;
    const dataPadY = Math.max(5, cellTextH * 0.75);

    const wrappedRows = tableDataRows.map((row) => {
      const cells = [
        wrapCadText(row.beaconFrom, innerColW[0], cellTextH),
        wrapCadText(row.northingX, innerColW[1], cellTextH),
        wrapCadText(row.eastingY, innerColW[2], cellTextH),
        wrapCadText(row.bearingFormatted, innerColW[3], cellTextH),
        wrapCadText(row.distanceFormatted, innerColW[4], cellTextH),
        wrapCadText(row.beaconTo, innerColW[5], cellTextH),
      ];
      const maxLines = Math.max(1, ...cells.map((c) => c.length));
      const height = Math.max(cellTextH * 1.9, maxLines * dataLineAdvance + dataPadY);
      return { cells, height };
    });

    const dataTotalH = wrappedRows.reduce((s, r) => s + r.height, 0);
    const totalTableH = titleRowH + headerRowH + dataTotalH;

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

    const tblPlacement = opts.tablePlacement || 'top';
    let tblLeft = cellEStart + gridOffsetFt;
    let tblTop = nMax - 15 * mapUnitFt;

    const plotNorthings = beacons.map((b) => b.northingFt);
    const plotMaxN = plotNorthings.length > 0 ? Math.max(...plotNorthings) : (nMin + nMax) / 2;
    const plotMinN = plotNorthings.length > 0 ? Math.min(...plotNorthings) : (nMin + nMax) / 2;

    const spaceAbove = nMax - plotMaxN;
    const spaceBelow = plotMinN - nMin;

    if (tblPlacement === 'custom' && config.tablePosition && (tableOffset.x !== 0 || tableOffset.y !== 0)) {
      tblLeft = fromSvgX(tableOffset.x);
      tblTop = fromSvgY(tableOffset.y);
    } else if (tblPlacement === 'top') {
      tblLeft = cellEStart + gridOffsetFt;
      if (spaceAbove >= totalTableH + 30 * mapUnitFt || spaceAbove >= spaceBelow) {
        tblTop = nMax - 15 * mapUnitFt;
      } else {
        tblTop = plotMinN - 30 * mapUnitFt;
      }
    } else if (tblPlacement === 'bottom') {
      tblLeft = cellEStart + gridOffsetFt;
      tblTop = plotMinN - 30 * mapUnitFt;
    } else if (tblPlacement === 'top_right') {
      tblLeft = Math.max(eMin + gridOffsetFt, cellEEnd - gridOffsetFt - tableWidth);
      tblTop = nMax - 15 * mapUnitFt;
    } else if (tblPlacement === 'top_left') {
      tblLeft = eMin + gridOffsetFt;
      tblTop = nMax - 15 * mapUnitFt;
    } else if (tblPlacement === 'bottom_right') {
      tblLeft = Math.max(eMin + gridOffsetFt, cellEEnd - gridOffsetFt - tableWidth);
      tblTop = nMin + totalTableH + 15 * mapUnitFt;
    } else if (tblPlacement === 'bottom_left') {
      tblLeft = eMin + gridOffsetFt;
      tblTop = nMin + totalTableH + 15 * mapUnitFt;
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
      titleBottomY - 1.2 * mapUnitFt,
      tblRight,
      titleBottomY - 1.2 * mapUnitFt
    );

    // Column header bottom divider line
    const headerBottomY = titleBottomY - headerRowH;
    builder.addLine('SCHEDULE_TABLE', tblLeft, headerBottomY, tblRight, headerBottomY);

    const c0 = tblLeft;
    const c1 = c0 + colW[0];
    const c2 = c1 + colW[1];
    const c3 = c2 + colW[2];
    const c4 = c3 + colW[3];
    const c5 = c4 + colW[4];
    const c6 = tblRight;
    const colEdges = [c0, c1, c2, c3, c4, c5, c6];

    // Vertical column divider lines (drawn from titleBottomY down to tblBottom)
    builder.addLine('SCHEDULE_TABLE', c1, tblBottom, c1, titleBottomY);
    builder.addLine('SCHEDULE_TABLE', c2, tblBottom, c2, titleBottomY);
    builder.addLine('SCHEDULE_TABLE', c3, tblBottom, c3, titleBottomY);
    builder.addLine('SCHEDULE_TABLE', c4, tblBottom, c4, titleBottomY);
    builder.addLine('SCHEDULE_TABLE', c5, tblBottom, c5, titleBottomY);

    // Title text: "PLAN DATA" centered
    builder.addText(
      'PLAN_DATA_TABLE',
      (tblLeft + tblRight) / 2,
      tblTop - titleRowH / 2,
      'PLAN DATA',
      titleTextH,
      'center',
      'middle',
      0,
      'Standard',
      tableWidth - padX2
    );

    // Wrapped Column Headers centered horizontally & vertically in each column
    wrappedHeaders.forEach((hdr, j) => {
      const colMidX = (colEdges[j] + colEdges[j + 1]) / 2;
      if (hdr.subLines.length === 0) {
        builder.addText(
          'PLAN_DATA_TABLE',
          colMidX,
          titleBottomY - headerRowH / 2,
          hdr.mainLines.join('\n'),
          headerTextH,
          'center',
          'middle',
          0,
          'Standard',
          innerColW[j]
        );
      } else {
        const blockTop = titleBottomY - (headerRowH - hdr.totalH) / 2;
        const mainMidY = blockTop - hdr.mainH / 2;
        const subMidY = blockTop - hdr.mainH - headerSubGap - (hdr.subH - headerSubGap) / 2;
        builder.addText(
          'PLAN_DATA_TABLE',
          colMidX,
          mainMidY,
          hdr.mainLines.join('\n'),
          headerTextH,
          'center',
          'middle',
          0,
          'Standard',
          innerColW[j]
        );
        builder.addText(
          'PLAN_DATA_TABLE',
          colMidX,
          subMidY,
          hdr.subLines.join('\n'),
          subHeaderTextH,
          'center',
          'middle',
          0,
          'Standard',
          innerColW[j]
        );
      }
    });

    // Wrapped Data Rows (Text Height = 10 by default, or user-chosen height from Export Dialog)
    let curRowTop = headerBottomY;
    wrappedRows.forEach((row) => {
      const rowBottom = curRowTop - row.height;
      const rowMidY = (curRowTop + rowBottom) / 2;

      // Horizontal row divider line
      builder.addLine('PLAN_DATA_TABLE', tblLeft, rowBottom, tblRight, rowBottom);

      row.cells.forEach((cellLines, j) => {
        const colMidX = (colEdges[j] + colEdges[j + 1]) / 2;
        builder.addText(
          'PLAN_DATA_TABLE',
          colMidX,
          rowMidY,
          cellLines.join('\n'),
          cellTextH,
          'center',
          'middle',
          0,
          'Standard',
          innerColW[j]
        );
      });

      curRowTop = rowBottom;
    });
  }

  // -------------------------------------------------------------
  // 7. CONDITIONAL GRID LINES & VALUES (Switchable: border_trimmed | edge_ticks + truncated 500 ft index lines)
  // -------------------------------------------------------------
  const valTextH = config.gridTextHeight !== undefined && config.gridTextHeight > 0
    ? config.gridTextHeight
    : DEFAULT_GRID_TEXT_HEIGHT;

  if (gridStyle === 'border_trimmed') {
    const mapBorderLeft = headerLeft;
    const mapBorderRight = headerRight;
    const mapBorderTop = headerBottom;
    const mapBorderBottom = footerTop;

    const topLblY = nMax + Math.min(85 * sheetUnitFt, Math.max(25 * mapUnitFt, (mapBorderTop - nMax) * 0.45));
    const botLblY = nMin - Math.min(85 * sheetUnitFt, Math.max(25 * mapUnitFt, (nMin - mapBorderBottom) * 0.45));
    const leftLblX = eMin - Math.min(95 * sheetUnitFt, Math.max(30 * mapUnitFt, (eMin - mapBorderLeft) * 0.36));
    const rightLblX = eMax + Math.min(95 * sheetUnitFt, Math.max(30 * mapUnitFt, (mapBorderRight - eMax) * 0.36));

    const vHalfGap = valTextH * 0.85;
    const eVertGaps: Array<[number, number]> = opts.includeGridLabels
      ? [
          [botLblY - vHalfGap, botLblY + vHalfGap],
          [topLblY - vHalfGap, topLblY + vHalfGap],
        ]
      : [];

    if (opts.includeGridLines) {
      // Full Easting Grid Lines hitting top/bottom sheet borders cleanly trimmed around text
      gridInfo.eastings.forEach((e) => {
        const segs = computeTrimmedSegments1D(mapBorderBottom, mapBorderTop, eVertGaps);
        segs.forEach(([y1, y2]) => {
          builder.addLine('GRID_LINES', e, y1, e, y2);
        });
      });

      // Truncated 500 ft / Index Easting Lines (stubs from border across bounding grid line; never cross plot)
      (gridInfo.truncatedEastings || []).forEach((te) => {
        const botSegs = computeTrimmedSegments1D(
          mapBorderBottom,
          nMin + te.minSideStubFt,
          opts.includeGridLabels ? [[botLblY - vHalfGap, botLblY + vHalfGap]] : []
        );
        botSegs.forEach(([y1, y2]) => {
          builder.addLine('GRID_LINES', te.value, y1, te.value, y2);
        });

        const topSegs = computeTrimmedSegments1D(
          nMax - te.maxSideStubFt,
          mapBorderTop,
          opts.includeGridLabels ? [[topLblY - vHalfGap, topLblY + vHalfGap]] : []
        );
        topSegs.forEach(([y1, y2]) => {
          builder.addLine('GRID_LINES', te.value, y1, te.value, y2);
        });
      });

      // Full Northing Grid Lines hitting left/right sheet borders cleanly trimmed around text
      gridInfo.northings.forEach((n) => {
        const labelStr = `${n} N`;
        const hHalfGap = (labelStr.length * valTextH * 0.72) / 2 + valTextH * 0.45;
        const hGaps: Array<[number, number]> = opts.includeGridLabels
          ? [
              [leftLblX - hHalfGap, leftLblX + hHalfGap],
              [rightLblX - hHalfGap, rightLblX + hHalfGap],
            ]
          : [];
        const segs = computeTrimmedSegments1D(mapBorderLeft, mapBorderRight, hGaps);
        segs.forEach(([x1, x2]) => {
          builder.addLine('GRID_LINES', x1, n, x2, n);
        });
      });

      // Truncated 500 ft / Index Northing Lines (stubs from left/right borders across bounding grid line; never cross plot)
      (gridInfo.truncatedNorthings || []).forEach((tn) => {
        const labelStr = `${tn.value} N`;
        const hHalfGap = (labelStr.length * valTextH * 0.72) / 2 + valTextH * 0.45;

        const leftSegs = computeTrimmedSegments1D(
          mapBorderLeft,
          eMin + tn.minSideStubFt,
          opts.includeGridLabels ? [[leftLblX - hHalfGap, leftLblX + hHalfGap]] : []
        );
        leftSegs.forEach(([x1, x2]) => {
          builder.addLine('GRID_LINES', x1, tn.value, x2, tn.value);
        });

        const rightSegs = computeTrimmedSegments1D(
          eMax - tn.maxSideStubFt,
          mapBorderRight,
          opts.includeGridLabels ? [[rightLblX - hHalfGap, rightLblX + hHalfGap]] : []
        );
        rightSegs.forEach(([x1, x2]) => {
          builder.addLine('GRID_LINES', x1, tn.value, x2, tn.value);
        });
      });

      // Crosshair intersection ticks
      const crossLen = 6 * mapUnitFt;
      gridInfo.crosshairs.forEach((ch) => {
        builder.addLine('GRID_LINES', ch.easting - crossLen, ch.northing, ch.easting + crossLen, ch.northing);
        builder.addLine('GRID_LINES', ch.easting, ch.northing - crossLen, ch.easting, ch.northing + crossLen);
      });
    }

    if (opts.includeGridLabels) {
      const allEastings = [
        ...gridInfo.eastings,
        ...(gridInfo.truncatedEastings || []).map((t) => t.value),
      ];
      allEastings.forEach((e) => {
        builder.addText('GRID_LABELS', e, topLblY, `${e} E`, valTextH, 'center', 'middle');
        builder.addText('GRID_LABELS', e, botLblY, `${e} E`, valTextH, 'center', 'middle');
      });

      const allNorthings = [
        ...gridInfo.northings,
        ...(gridInfo.truncatedNorthings || []).map((t) => t.value),
      ];
      allNorthings.forEach((n) => {
        builder.addText('GRID_LABELS', leftLblX, n, `${n} N`, valTextH, 'center', 'middle');
        builder.addText('GRID_LABELS', rightLblX, n, `${n} N`, valTextH, 'center', 'middle');
      });
    }
  } else {
    // Classic edge_ticks mode: grid lines stop just at edge ticks beside coordinate text without hitting sheet borders
    const outerTickFt = 14 * mapUnitFt;
    if (opts.includeGridLines) {
      gridInfo.eastings.forEach((e) => {
        builder.addLine('GRID_LINES', e, nMin, e, nMax);
      });
      gridInfo.northings.forEach((n) => {
        builder.addLine('GRID_LINES', eMin, n, eMax, n);
      });
      // Truncated 500 ft / Index Grid stubs (stopping well outside plot)
      (gridInfo.truncatedEastings || []).forEach((te) => {
        builder.addLine('GRID_LINES', te.value, nMin - outerTickFt, te.value, nMin + te.minSideStubFt);
        builder.addLine('GRID_LINES', te.value, nMax - te.maxSideStubFt, te.value, nMax + outerTickFt);
      });
      (gridInfo.truncatedNorthings || []).forEach((tn) => {
        builder.addLine('GRID_LINES', eMin - outerTickFt, tn.value, eMin + tn.minSideStubFt, tn.value);
        builder.addLine('GRID_LINES', eMax - tn.maxSideStubFt, tn.value, eMax + outerTickFt, tn.value);
      });

      const crossLen = 6 * mapUnitFt;
      gridInfo.crosshairs.forEach((ch) => {
        builder.addLine('GRID_LINES', ch.easting - crossLen, ch.northing, ch.easting + crossLen, ch.northing);
        builder.addLine('GRID_LINES', ch.easting, ch.northing - crossLen, ch.easting, ch.northing + crossLen);
      });
    }

    if (opts.includeGridLabels) {
      const labelOffsetV = 18 * mapUnitFt;
      const labelOffsetH = 18 * mapUnitFt;
      const allEastings = [
        ...gridInfo.eastings,
        ...(gridInfo.truncatedEastings || []).map((t) => t.value),
      ];
      allEastings.forEach((e) => {
        builder.addText('GRID_LABELS', e, nMax + labelOffsetV, `${e.toLocaleString()} E`, valTextH, 'center', 'bottom');
        builder.addText('GRID_LABELS', e, nMin - labelOffsetV, `${e.toLocaleString()} E`, valTextH, 'center', 'top');
      });

      const allNorthings = [
        ...gridInfo.northings,
        ...(gridInfo.truncatedNorthings || []).map((t) => t.value),
      ];
      allNorthings.forEach((n) => {
        builder.addText('GRID_LABELS', eMin - labelOffsetH, n, `${n.toLocaleString()} N`, valTextH, 'right', 'middle');
        builder.addText('GRID_LABELS', eMax + labelOffsetH, n, `${n.toLocaleString()} N`, valTextH, 'left', 'middle');
      });
    }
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
      const arrowLen = 14 * mapUnitFt;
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
    builder.addCircle('DIAGRAM_OF_SURVEY', cp.eastingFt, cp.northingFt, 6 * mapUnitFt);
    builder.addText(
      'DIAGRAM_OF_SURVEY',
      cp.eastingFt,
      cp.northingFt + 10 * mapUnitFt,
      cp.name,
      5.5 * mapUnitFt,
      'center',
      'bottom'
    );

    // Closure check station & double arrow tie ray
    if (opts.includeControlPoints && config.closurePoint) {
      const cl = config.closurePoint;
      builder.addLine('DIAGRAM_OF_SURVEY', cp.eastingFt, cp.northingFt, cl.eastingFt, cl.northingFt, 'CONTINUOUS');
      builder.addCircle('DIAGRAM_OF_SURVEY', cl.eastingFt, cl.northingFt, 6 * mapUnitFt);
      builder.addText(
        'DIAGRAM_OF_SURVEY',
        cl.eastingFt,
        cl.northingFt + 10 * mapUnitFt,
        cl.name,
        5.5 * mapUnitFt,
        'center',
        'bottom'
      );
    }

    // Statutory requirement: The Diagram of Survey should always have "NOT DRAWN TO SCALE" at the bottom (v3.3.4)
    const diagMidE = (eMin + eMax) / 2;
    const diagBottomN = nMin - 24 * mapUnitFt;
    builder.addText(
      'DIAGRAM_OF_SURVEY',
      diagMidE,
      diagBottomN,
      'NOT DRAWN TO SCALE',
      7.0 * mapUnitFt,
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
