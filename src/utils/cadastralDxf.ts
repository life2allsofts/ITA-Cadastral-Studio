/**
 * MapForge Cadastral Plan DXF / DWG Export Generator (v3.2.4)
 * Generates standard AutoCAD ASCII DXF (AC1009 / R12-2000) representing
 * the complete Cadastral Plan Sheet layout or selective layers:
 *   - Master Sheet Border & Margin Neatlines (A4 to A0)
 *   - Header Section (Title, Client, Locality, District, Region, Scale, Area)
 *   - Cadastral Map Plot (Boundary Polygon in EPSG:2136 survey feet, Beacons, Bearings, Distances)
 *   - Dedicated ROADS Layer (Closed boundary polylines, parallel offset lines, centerlines, text labels)
 *   - Vector North Arrow
 *   - Coordinate Schedule Data Table (Vector grid lines, headers, rows)
 *   - 3-Column Statutory Surveyor Certification Footer
 *   - Conditional Grid Lines & Coordinate Values
 *   - Remote Control Points & Tie Lines (OPTIONAL / EXCLUDED by default in v3.2.4 to prevent far-away empty space)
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
} from './cadastralPlan';

export interface CadastralAreaStats {
  acres: number;
  hectares: number;
  sqFt: number;
  sqMeters: number;
}

export interface CadastralDxfExportOptions {
  includeLayoutBorder?: boolean;      // Master Sheet Border & Margin Neatlines (SHEET_BORDER)
  includeHeader?: boolean;            // Title Block, Client, Scale, Locality/District/Region (HEADER_TITLE)
  includeParcelBoundary?: boolean;    // Boundary polygon & centroid area text (PARCEL_BOUNDARY, PARCEL_AREA)
  includeBeacons?: boolean;           // Corner Beacons & Beacon ID Labels (BEACONS, BEACON_LABELS)
  includeBearingsDistances?: boolean; // Bearing & Distance annotations on boundary (BEARINGS_DISTANCES)
  includeDataTable?: boolean;         // Coordinate schedule table (SCHEDULE_TABLE)
  includeNorthArrow?: boolean;        // Vector North Arrow (NORTH_ARROW)
  includeFooter?: boolean;            // Statutory Surveyor Certification Footer (CERTIFICATE_FOOTER)
  includeRoads?: boolean;             // Road corridors, offset lines, centerlines, and text (ROADS)
  includeGridLines?: boolean;         // Ghana Grid net lines & crosshairs (GRID_LINES)
  includeGridLabels?: boolean;        // Grid coordinate values on margins (GRID_LABELS)
  includeControlPoints?: boolean;     // Control points, reference stations & tie lines (TIE_LINES) - FALSE BY DEFAULT!
  format?: 'dxf' | 'dwg';
}

interface DxfEntity {
  type: string;
  layer: string;
  lines: string[];
}

class DxfBuilder {
  private entities: DxfEntity[] = [];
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

    const lines = [
      '0', 'TEXT',
      '8', layer,
      '10', x.toFixed(3),
      '20', y.toFixed(3),
      '30', '0.000',
      '40', Math.max(1.0, height).toFixed(3),
      '1', text,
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

    // 1. HEADER SECTION
    lines.push('0', 'SECTION', '2', 'HEADER');
    lines.push('9', '$ACADVER', '1', 'AC1009'); // AutoCAD R12 / 2000 AC1009 universal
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
    lines.push('0', 'ENDSEC');

    // 2. TABLES SECTION
    lines.push('0', 'SECTION', '2', 'TABLES');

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
    const layers = [
      { name: '0', color: 7, linetype: 'CONTINUOUS' },
      { name: 'SHEET_BORDER', color: 7, linetype: 'CONTINUOUS' }, // White / Black border
      { name: 'HEADER_TITLE', color: 2, linetype: 'CONTINUOUS' }, // Yellow title and details
      { name: 'PARCEL_BOUNDARY', color: 1, linetype: 'CONTINUOUS' }, // Red cadastral boundary
      { name: 'ROADS', color: 30, linetype: 'DASHED' }, // Orange road reservations (AutoCAD Color 30)
      { name: 'BEACONS', color: 3, linetype: 'CONTINUOUS' }, // Green beacon circles
      { name: 'BEACON_LABELS', color: 7, linetype: 'CONTINUOUS' }, // White beacon names
      { name: 'BEARINGS_DISTANCES', color: 4, linetype: 'CONTINUOUS' }, // Cyan bearing/distance
      { name: 'TIE_LINES', color: 6, linetype: 'DASHED' }, // Magenta dashed tie line
      { name: 'NORTH_ARROW', color: 5, linetype: 'CONTINUOUS' }, // Blue orientation
      { name: 'SCHEDULE_TABLE', color: 7, linetype: 'CONTINUOUS' }, // White schedule table
      { name: 'CERTIFICATE_FOOTER', color: 2, linetype: 'CONTINUOUS' }, // Yellow surveyor footer
      { name: 'GRID_NEATLINE', color: 8, linetype: 'CONTINUOUS' }, // Grey inner neatline
      { name: 'GRID_LINES', color: 8, linetype: 'CONTINUOUS' }, // Grey grid lines
      { name: 'GRID_LABELS', color: 7, linetype: 'CONTINUOUS' }, // White coordinate numbers
      { name: 'PARCEL_AREA', color: 5, linetype: 'CONTINUOUS' }, // Blue area text
    ];

    lines.push('0', 'TABLE', '2', 'LAYER', '70', layers.length.toString());
    for (const lyr of layers) {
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

    return lines.join('\n');
  }
}

/**
 * Generates an AutoCAD ASCII DXF (Release 12 / 2000 AC1009) string for a Cadastral Plan.
 * Exports the plot along with the full sheet layout or selected components.
 * In v3.2.4, remote control points are EXCLUDED by default to ensure AutoCAD zoom-to-fit
 * frames the parcel cleanly without miles of empty space.
 */
export function exportCadastralPlanToDXF(
  config: CadastralPlanConfig,
  areaStats?: CadastralAreaStats,
  boundarySchedule?: CadastralBoundaryScheduleRow[],
  options?: CadastralDxfExportOptions
): string {
  const opts: Required<CadastralDxfExportOptions> = {
    includeLayoutBorder: options?.includeLayoutBorder ?? true,
    includeHeader: options?.includeHeader ?? true,
    includeParcelBoundary: options?.includeParcelBoundary ?? true,
    includeBeacons: options?.includeBeacons ?? true,
    includeBearingsDistances: options?.includeBearingsDistances ?? true,
    includeDataTable: options?.includeDataTable ?? true,
    includeNorthArrow: options?.includeNorthArrow ?? true,
    includeFooter: options?.includeFooter ?? true,
    includeRoads: options?.includeRoads ?? true,
    includeGridLines: options?.includeGridLines ?? (config.showGridLines === true),
    includeGridLabels: options?.includeGridLabels ?? (config.showGridValues === true),
    includeControlPoints: options?.includeControlPoints ?? false, // False by default in v3.2.4!
    format: options?.format ?? 'dxf',
  };

  const builder = new DxfBuilder();

  const beacons = config.beacons || [];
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

  // Derive master sheet extents based on paper preview dimensions
  const sheetWidthFt = paperDim.previewWidthPx * feetPerPx;
  const sheetHeightFt = paperDim.previewHeightPx * feetPerPx;

  // Center sheet around the map neatline
  const neatlineCenterE = (eMin + eMax) / 2;
  const neatlineCenterN = (nMin + nMax) / 2;

  const sheetLeft = neatlineCenterE - sheetWidthFt / 2;
  const sheetRight = neatlineCenterE + sheetWidthFt / 2;
  const sheetBottom = neatlineCenterN - sheetHeightFt / 2;
  const sheetTop = neatlineCenterN + sheetHeightFt / 2;

  const marginFt = 16 * scaleFactor * feetPerPx;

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
    const headerTop = sheetTop - marginFt;
    const headerHeight = 150 * scaleFactor * feetPerPx;
    const headerBottom = headerTop - headerHeight;
    const headerWidth = sheetRight - sheetLeft - 2 * marginFt;
    const headerLeft = sheetLeft + marginFt;
    const headerRight = sheetRight - marginFt;
    const headerCenterX = (headerLeft + headerRight) / 2;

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
      `— ${config.legendDescription || 'Shewn Edged Pink'} —`,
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
    const footerBottom = sheetBottom + marginFt;
    const footerHeight = 140 * scaleFactor * feetPerPx;
    const footerTop = footerBottom + footerHeight;
    const footerWidth = sheetRight - sheetLeft - 2 * marginFt;
    const footerLeft = sheetLeft + marginFt;
    const footerRight = sheetRight - marginFt;

    builder.addRect('CERTIFICATE_FOOTER', footerLeft, footerBottom, footerRight, footerTop);

    const footerCols = config.footerColumnWidths || [38, 36, 26];
    const fCol1Right = footerLeft + (footerWidth * footerCols[0]) / 100;
    const fCol2Right = fCol1Right + (footerWidth * footerCols[1]) / 100;

    builder.addLine('CERTIFICATE_FOOTER', fCol1Right, footerBottom, fCol1Right, footerTop);
    builder.addLine('CERTIFICATE_FOOTER', fCol2Right, footerBottom, fCol2Right, footerTop);

    // Footer Column 1: Licensed Surveyor's Certificate
    const f1CenterX = (footerLeft + fCol1Right) / 2;
    builder.addText(
      'CERTIFICATE_FOOTER',
      f1CenterX,
      footerTop - 18 * scaleFactor * feetPerPx,
      "LICENSED SURVEYOR'S CERTIFICATE",
      8.5 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
    builder.addText(
      'CERTIFICATE_FOOTER',
      footerLeft + 15 * feetPerPx,
      footerTop - 36 * scaleFactor * feetPerPx,
      `I, ${(config.surveyorName || 'SURVEYOR').toUpperCase()},`,
      7.5 * scaleFactor * feetPerPx,
      'left',
      'middle'
    );
    builder.addText(
      'CERTIFICATE_FOOTER',
      footerLeft + 15 * feetPerPx,
      footerTop - 50 * scaleFactor * feetPerPx,
      'licensed surveyor, certify that this plan is faithfully and correctly',
      6.5 * scaleFactor * feetPerPx,
      'left',
      'middle'
    );
    builder.addText(
      'CERTIFICATE_FOOTER',
      footerLeft + 15 * feetPerPx,
      footerTop - 62 * scaleFactor * feetPerPx,
      'executed and accurately shows the land within the limits described.',
      6.5 * scaleFactor * feetPerPx,
      'left',
      'middle'
    );
    builder.addText(
      'CERTIFICATE_FOOTER',
      footerLeft + 15 * feetPerPx,
      footerTop - 86 * scaleFactor * feetPerPx,
      'SIGNATURE: ...................................................',
      6.5 * scaleFactor * feetPerPx,
      'left',
      'middle'
    );
    builder.addText(
      'CERTIFICATE_FOOTER',
      footerLeft + 15 * feetPerPx,
      footerTop - 104 * scaleFactor * feetPerPx,
      `DATE: ${config.surveyDate || ''}`,
      7.0 * scaleFactor * feetPerPx,
      'left',
      'middle'
    );
    builder.addText(
      'CERTIFICATE_FOOTER',
      footerLeft + 15 * feetPerPx,
      footerTop - 120 * scaleFactor * feetPerPx,
      `LICENSED SURVEYOR NO: ${config.surveyorLicenseNo || ''}`,
      7.0 * scaleFactor * feetPerPx,
      'left',
      'middle'
    );

    // Footer Column 2: Director of Surveys Approval
    const f2CenterX = (fCol1Right + fCol2Right) / 2;
    builder.addText(
      'CERTIFICATE_FOOTER',
      f2CenterX,
      footerTop - 20 * scaleFactor * feetPerPx,
      'APPROVED',
      9.5 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
    builder.addText(
      'CERTIFICATE_FOOTER',
      f2CenterX,
      footerTop - 55 * scaleFactor * feetPerPx,
      '...................................................',
      7.0 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
    builder.addText(
      'CERTIFICATE_FOOTER',
      f2CenterX,
      footerTop - 74 * scaleFactor * feetPerPx,
      config.forDirectorTitle || 'FOR: DIRECTOR OF SURVEYS',
      8.0 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
    builder.addText(
      'CERTIFICATE_FOOTER',
      f2CenterX,
      footerTop - 92 * scaleFactor * feetPerPx,
      `REGIONAL SURVEYOR: ${config.regionalSurveyorOffice || config.region || ''}`,
      7.0 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
    builder.addText(
      'CERTIFICATE_FOOTER',
      f2CenterX,
      footerTop - 110 * scaleFactor * feetPerPx,
      `DATE: ${config.directorOfSurveysDate || config.surveyDate || ''}`,
      7.0 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );

    // Footer Column 3: Regional Surveyor Code & Lands Commission Seal
    const f3CenterX = (fCol2Right + footerRight) / 2;
    builder.addText(
      'CERTIFICATE_FOOTER',
      f3CenterX,
      footerTop - 25 * scaleFactor * feetPerPx,
      'LANDS COMMISSION',
      8.5 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
    builder.addText(
      'CERTIFICATE_FOOTER',
      f3CenterX,
      footerTop - 50 * scaleFactor * feetPerPx,
      `CODE: ${config.regionalSurveyorCode || 'GAR'}`,
      9.0 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
    builder.addText(
      'CERTIFICATE_FOOTER',
      f3CenterX,
      footerTop - 75 * scaleFactor * feetPerPx,
      `REF: ${(config.locality || 'PLAN').slice(0, 4).toUpperCase()}/${new Date().getFullYear()}`,
      8.0 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
    builder.addText(
      'CERTIFICATE_FOOTER',
      f3CenterX,
      footerTop - 110 * scaleFactor * feetPerPx,
      'MERIDIAN 1° WEST',
      7.0 * scaleFactor * feetPerPx,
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

      // Beacon Name Label
      const offsetX = (b.offsetX || 8) * feetPerPx;
      const offsetY = (b.offsetY || 8) * feetPerPx;
      builder.addText(
        'BEACON_LABELS',
        b.eastingFt + offsetX,
        b.northingFt + offsetY,
        b.name,
        6.5 * scaleFactor * feetPerPx,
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
  if (opts.includeControlPoints && config.tieLines && config.tieLines.length > 0) {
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
        const tieBearing = `${tie.bearingDeg}° ${tie.bearingMin}' 00"`;

        builder.addText(
          'TIE_LINES',
          tieMidE,
          tieMidN,
          `TIE: ${tieBearing}  ${tie.distanceFt.toFixed(1)}'`,
          5.5 * scaleFactor * feetPerPx,
          'center',
          'middle'
        );
      }
    });
  }

  // Parcel Centroid Area Text
  if (opts.includeParcelBoundary && beacons.length >= 3) {
    const avgE = beacons.reduce((sum, b) => sum + b.eastingFt, 0) / beacons.length;
    const avgN = beacons.reduce((sum, b) => sum + b.northingFt, 0) / beacons.length;
    const areaText = areaStats
      ? `AREA = ${areaStats.acres.toFixed(2)} ACRES (${areaStats.hectares.toFixed(2)} HA)`
      : `PARCEL BOUNDARY`;

    builder.addText(
      'PARCEL_AREA',
      avgE,
      avgN,
      areaText,
      8.0 * scaleFactor * feetPerPx,
      'center',
      'middle'
    );
  }

  // -------------------------------------------------------------
  // 5. VECTOR NORTH ARROW
  // -------------------------------------------------------------
  if (opts.includeNorthArrow) {
    const naOffset = config.northArrowPosition || { x: 0, y: 0 };
    const naX = eMax - 60 * scaleFactor * feetPerPx + naOffset.x * feetPerPx;
    const naY = nMax - 60 * scaleFactor * feetPerPx - naOffset.y * feetPerPx;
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
  }

  // -------------------------------------------------------------
  // 6. COORDINATE SCHEDULE DATA TABLE
  // -------------------------------------------------------------
  const scheduleRows = boundarySchedule || [];
  if (opts.includeDataTable && scheduleRows.length > 0) {
    const tableOffset = config.tablePosition || { x: 0, y: 0 };

    // Default table placement: inside sheet or alongside neatline
    const tableWidth = Math.min(260 * scaleFactor * feetPerPx, (sheetRight - eMax) * 0.95 || 260 * feetPerPx);
    const tblLeft =
      tableOffset.x !== 0
        ? fromSvgX(tableOffset.x)
        : Math.min(eMax + 20 * scaleFactor * feetPerPx, sheetRight - tableWidth - 10 * feetPerPx);

    const tblTop =
      tableOffset.y !== 0
        ? fromSvgY(tableOffset.y)
        : nMax - 10 * scaleFactor * feetPerPx;

    const rowHeight = 14 * scaleFactor * feetPerPx;
    const headerRowH = 22 * scaleFactor * feetPerPx;
    const totalTableH = headerRowH + scheduleRows.length * rowHeight;
    const tblBottom = tblTop - totalTableH;
    const tblRight = tblLeft + tableWidth;

    // Table outer border & header row divider
    builder.addRect('SCHEDULE_TABLE', tblLeft, tblBottom, tblRight, tblTop);
    builder.addLine('SCHEDULE_TABLE', tblLeft, tblTop - headerRowH, tblRight, tblTop - headerRowH);

    // Column widths (proportions: 22%, 24%, 24%, 16%, 14%)
    const colW = [
      tableWidth * 0.22,
      tableWidth * 0.24,
      tableWidth * 0.24,
      tableWidth * 0.16,
      tableWidth * 0.14,
    ];

    const c1X = tblLeft + colW[0];
    const c2X = c1X + colW[1];
    const c3X = c2X + colW[2];
    const c4X = c3X + colW[3];

    builder.addLine('SCHEDULE_TABLE', c1X, tblBottom, c1X, tblTop);
    builder.addLine('SCHEDULE_TABLE', c2X, tblBottom, c2X, tblTop);
    builder.addLine('SCHEDULE_TABLE', c3X, tblBottom, c3X, tblTop);
    builder.addLine('SCHEDULE_TABLE', c4X, tblBottom, c4X, tblTop);

    // Column Headers
    const hTextY = tblTop - headerRowH / 2;
    const hSize = 5.5 * scaleFactor * feetPerPx;

    builder.addText('SCHEDULE_TABLE', tblLeft + colW[0] / 2, hTextY, 'POINT', hSize, 'center', 'middle');
    builder.addText('SCHEDULE_TABLE', c1X + colW[1] / 2, hTextY, 'NORTHING (X)', hSize, 'center', 'middle');
    builder.addText('SCHEDULE_TABLE', c2X + colW[2] / 2, hTextY, 'EASTING (Y)', hSize, 'center', 'middle');
    builder.addText('SCHEDULE_TABLE', c3X + colW[3] / 2, hTextY, 'BEARING', hSize, 'center', 'middle');
    builder.addText('SCHEDULE_TABLE', c4X + colW[4] / 2, hTextY, 'DIST (FT)', hSize, 'center', 'middle');

    // Data Rows
    scheduleRows.forEach((row, rIdx) => {
      const rowTop = tblTop - headerRowH - rIdx * rowHeight;
      const rowMidY = rowTop - rowHeight / 2;
      const cellTextH = 5.0 * scaleFactor * feetPerPx;

      // Horizontal row divider line
      builder.addLine('SCHEDULE_TABLE', tblLeft, rowTop - rowHeight, tblRight, rowTop - rowHeight);

      builder.addText('SCHEDULE_TABLE', tblLeft + 6 * feetPerPx, rowMidY, row.beaconFrom, cellTextH, 'left', 'middle');
      builder.addText('SCHEDULE_TABLE', c1X + colW[1] - 6 * feetPerPx, rowMidY, row.northingX.toFixed(2), cellTextH, 'right', 'middle');
      builder.addText('SCHEDULE_TABLE', c2X + colW[2] - 6 * feetPerPx, rowMidY, row.eastingY.toFixed(2), cellTextH, 'right', 'middle');
      builder.addText('SCHEDULE_TABLE', c3X + colW[3] / 2, rowMidY, `${String(row.bearingDeg).padStart(3, '0')}°${String(row.bearingMin).padStart(2, '0')}'`, cellTextH, 'center', 'middle');
      builder.addText('SCHEDULE_TABLE', c4X + colW[4] - 6 * feetPerPx, rowMidY, row.distanceFt.toFixed(1), cellTextH, 'right', 'middle');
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
    const valTextH = 5.5 * scaleFactor * feetPerPx;
    // Easting labels (Top & Bottom neatline)
    gridInfo.eastings.forEach((e) => {
      builder.addText('GRID_LABELS', e, nMax + 6 * feetPerPx, `E ${e.toLocaleString()}`, valTextH, 'center', 'bottom');
      builder.addText('GRID_LABELS', e, nMin - 6 * feetPerPx, `E ${e.toLocaleString()}`, valTextH, 'center', 'top');
    });
    // Northing labels (Left & Right neatline)
    gridInfo.northings.forEach((n) => {
      builder.addText('GRID_LABELS', eMin - 8 * feetPerPx, n, `N ${n.toLocaleString()}`, valTextH, 'right', 'middle');
      builder.addText('GRID_LABELS', eMax + 8 * feetPerPx, n, `N ${n.toLocaleString()}`, valTextH, 'left', 'middle');
    });
  }

  // Fallback bounding box (used only if no entities were recorded)
  const fallbackMin: [number, number] = [sheetLeft - 50, sheetBottom - 50];
  const fallbackMax: [number, number] = [sheetRight + 50, sheetTop + 50];

  return builder.toDxfString(fallbackMin, fallbackMax);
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
 * Downloads the Cadastral Plan formatted for AutoCAD DWG workflows.
 * AutoCAD, Civil 3D, and MicroStation open this directly with full vector
 * layout, master border, plot, title block, and schedule table.
 */
export function downloadCadastralDWG(
  config: CadastralPlanConfig,
  areaStats?: CadastralAreaStats,
  boundarySchedule?: CadastralBoundaryScheduleRow[],
  customFilename?: string,
  options?: CadastralDxfExportOptions
): string {
  const dxfContent = exportCadastralPlanToDXF(config, areaStats, boundarySchedule, {
    ...options,
    format: 'dwg',
  });
  const blob = new Blob([dxfContent], { type: 'application/octet-stream;charset=utf-8' });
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
}
