import { CadastralPlanConfig, BeaconEntry, CadastralBoundaryScheduleRow } from './cadastralPlan';
import { calculateBearingAndDistance } from './cadastralPlan';

export interface CadastralAreaStats {
  acres: number;
  hectares: number;
  sqFt: number;
  sqMeters: number;
}

/**
 * Generates an AutoCAD ASCII DXF (Release 12 / 2000 AC1009) string for a Cadastral Plan.
 * Coordinates are mapped in Ghana National Grid (EPSG:2136) survey feet:
 *   - Easting (Y) -> DXF X (Group Code 10/11)
 *   - Northing (X) -> DXF Y (Group Code 20/21)
 *   - Elevation (Z) -> DXF Z (Group Code 30/31)
 */
export function exportCadastralPlanToDXF(
  config: CadastralPlanConfig,
  areaStats?: CadastralAreaStats,
  boundarySchedule?: CadastralBoundaryScheduleRow[]
): string {
  const lines: string[] = [];

  // Determine bounding extents
  const beacons = config.beacons || [];
  const eastings = beacons.map((b) => b.eastingFt);
  const northings = beacons.map((b) => b.northingFt);

  const minE = Math.min(config.eastingMin || 0, ...(eastings.length > 0 ? eastings : [0]));
  const maxE = Math.max(config.eastingMax || 1000, ...(eastings.length > 0 ? eastings : [1000]));
  const minN = Math.min(config.northingMin || 0, ...(northings.length > 0 ? northings : [0]));
  const maxN = Math.max(config.northingMax || 1000, ...(northings.length > 0 ? northings : [1000]));

  // 1. HEADER SECTION
  lines.push('0', 'SECTION', '2', 'HEADER');
  lines.push('9', '$ACADVER', '1', 'AC1009'); // AutoCAD R12 / 2000 DXF
  lines.push('9', '$INSUNITS', '70', '2'); // 2 = US Survey Feet
  lines.push('9', '$MEASUREMENT', '70', '0'); // English (Imperial/Feet)
  lines.push('9', '$EXTMIN', '10', minE.toFixed(3), '20', minN.toFixed(3), '30', '0.000');
  lines.push('9', '$EXTMAX', '10', maxE.toFixed(3), '20', maxN.toFixed(3), '30', '0.000');
  lines.push('0', 'ENDSEC');

  // 2. TABLES SECTION (Linetypes & Layer Definitions)
  lines.push('0', 'SECTION', '2', 'TABLES');

  // Linetypes Table
  lines.push('0', 'TABLE', '2', 'LTYPE', '70', '2');
  lines.push('0', 'LTYPE', '2', 'CONTINUOUS', '70', '0', '3', 'Solid line', '72', '65', '73', '0', '40', '0.0');
  lines.push('0', 'LTYPE', '2', 'DASHED', '70', '0', '3', 'Dashed __ __ __', '72', '65', '73', '2', '40', '20.0', '49', '15.0', '49', '-5.0');
  lines.push('0', 'ENDTAB');

  // Layers Table
  const layers = [
    { name: '0', color: 7, linetype: 'CONTINUOUS' },
    { name: 'SURVEY_BOUNDARY', color: 1, linetype: 'CONTINUOUS' }, // Red (Cadastral boundary)
    { name: 'BEACONS', color: 3, linetype: 'CONTINUOUS' }, // Green (Beacon points & symbols)
    { name: 'BEACON_LABELS', color: 7, linetype: 'CONTINUOUS' }, // White/Black text
    { name: 'BEARINGS_DISTANCES', color: 4, linetype: 'CONTINUOUS' }, // Cyan
    { name: 'TIE_LINES', color: 6, linetype: 'DASHED' }, // Magenta dashed
    { name: 'GRID_NEATLINE', color: 8, linetype: 'CONTINUOUS' }, // Dark Grey
    { name: 'GRID_TICKS', color: 8, linetype: 'CONTINUOUS' }, // Dark Grey grid crosses
    { name: 'GRID_LABELS', color: 7, linetype: 'CONTINUOUS' }, // White/Black coordinates
    { name: 'PARCEL_AREA', color: 5, linetype: 'CONTINUOUS' }, // Blue
    { name: 'TITLE_BLOCK', color: 2, linetype: 'CONTINUOUS' }, // Yellow
    { name: 'SCHEDULE_TABLE', color: 7, linetype: 'CONTINUOUS' }, // White
  ];

  lines.push('0', 'TABLE', '2', 'LAYER', '70', layers.length.toString());
  for (const lyr of layers) {
    lines.push('0', 'LAYER', '2', lyr.name, '70', '0', '62', lyr.color.toString(), '6', lyr.linetype);
  }
  lines.push('0', 'ENDTAB');
  lines.push('0', 'ENDSEC');

  // 3. ENTITIES SECTION
  lines.push('0', 'SECTION', '2', 'ENTITIES');

  // A. Beacons (POINT, CIRCLE, and TEXT Label)
  beacons.forEach((b) => {
    // Point Entity
    lines.push('0', 'POINT');
    lines.push('8', 'BEACONS');
    lines.push('10', b.eastingFt.toFixed(3));
    lines.push('20', b.northingFt.toFixed(3));
    lines.push('30', '0.000');

    // Circular Beacon Symbol (Radius 3.0 ft)
    lines.push('0', 'CIRCLE');
    lines.push('8', 'BEACONS');
    lines.push('10', b.eastingFt.toFixed(3));
    lines.push('20', b.northingFt.toFixed(3));
    lines.push('30', '0.000');
    lines.push('40', '3.0');

    // Text Label Entity
    lines.push('0', 'TEXT');
    lines.push('8', 'BEACON_LABELS');
    lines.push('10', (b.eastingFt + 4.5).toFixed(3));
    lines.push('20', (b.northingFt + 4.5).toFixed(3));
    lines.push('30', '0.000');
    lines.push('40', '5.5'); // Text height (ft)
    lines.push('1', b.name);
  });

  // B. Boundary Lines & Bearing/Distance Annotations
  if (beacons.length >= 2) {
    const n = beacons.length;
    for (let i = 0; i < n; i++) {
      const cur = beacons[i];
      const next = beacons[(i + 1) % n];

      // LINE Entity for Boundary
      lines.push('0', 'LINE');
      lines.push('8', 'SURVEY_BOUNDARY');
      lines.push('10', cur.eastingFt.toFixed(3));
      lines.push('20', cur.northingFt.toFixed(3));
      lines.push('30', '0.000');
      lines.push('11', next.eastingFt.toFixed(3));
      lines.push('21', next.northingFt.toFixed(3));
      lines.push('31', '0.000');

      // Bearing & Distance calculation
      const { bearingFormatted, distanceFt } = calculateBearingAndDistance(
        cur.eastingFt,
        cur.northingFt,
        next.eastingFt,
        next.northingFt
      );

      const midE = (cur.eastingFt + next.eastingFt) / 2;
      const midN = (cur.northingFt + next.northingFt) / 2;

      lines.push('0', 'TEXT');
      lines.push('8', 'BEARINGS_DISTANCES');
      lines.push('10', midE.toFixed(3));
      lines.push('20', midN.toFixed(3));
      lines.push('30', '0.000');
      lines.push('40', '4.0');
      lines.push('1', `${bearingFormatted}  ${distanceFt.toFixed(1)}'`);
    }
  }

  // C. Tie Lines (from Reference Control Point to Plot Corner)
  if (config.tieLines && config.tieLines.length > 0) {
    config.tieLines.forEach((tie) => {
      const targetB = beacons.find((b) => b.name === tie.beaconTo) || beacons[0];
      if (targetB && tie.eastingY && tie.northingX) {
        // Tie Line Entity
        lines.push('0', 'LINE');
        lines.push('8', 'TIE_LINES');
        lines.push('10', tie.eastingY.toFixed(3));
        lines.push('20', tie.northingX.toFixed(3));
        lines.push('30', '0.000');
        lines.push('11', targetB.eastingFt.toFixed(3));
        lines.push('21', targetB.northingFt.toFixed(3));
        lines.push('31', '0.000');

        // Tie Control Point Marker
        lines.push('0', 'CIRCLE');
        lines.push('8', 'TIE_LINES');
        lines.push('10', tie.eastingY.toFixed(3));
        lines.push('20', tie.northingX.toFixed(3));
        lines.push('30', '0.000');
        lines.push('40', '4.5');

        // Control Point Name
        lines.push('0', 'TEXT');
        lines.push('8', 'TIE_LINES');
        lines.push('10', (tie.eastingY + 5).toFixed(3));
        lines.push('20', (tie.northingX + 5).toFixed(3));
        lines.push('30', '0.000');
        lines.push('40', '6.0');
        lines.push('1', tie.beaconFrom);

        // Tie Line Annotation
        const tieMidE = (tie.eastingY + targetB.eastingFt) / 2;
        const tieMidN = (tie.northingX + targetB.northingFt) / 2;
        const tieBearing = `${tie.bearingDeg}° ${tie.bearingMin}' 00"`;
        lines.push('0', 'TEXT');
        lines.push('8', 'TIE_LINES');
        lines.push('10', tieMidE.toFixed(3));
        lines.push('20', tieMidN.toFixed(3));
        lines.push('30', '0.000');
        lines.push('40', '4.5');
        lines.push('1', `TIE: ${tieBearing}  ${tie.distanceFt.toFixed(1)}'`);
      }
    });
  }

  // D. Coordinate Grid Neatline (Outer Bounding Box)
  if (config.eastingMin && config.eastingMax && config.northingMin && config.northingMax) {
    const eMin = config.eastingMin;
    const eMax = config.eastingMax;
    const nMin = config.northingMin;
    const nMax = config.northingMax;

    // 4 Border Lines
    const borderCoords = [
      [eMin, nMin, eMax, nMin],
      [eMax, nMin, eMax, nMax],
      [eMax, nMax, eMin, nMax],
      [eMin, nMax, eMin, nMin],
    ];

    borderCoords.forEach(([x1, y1, x2, y2]) => {
      lines.push('0', 'LINE');
      lines.push('8', 'GRID_NEATLINE');
      lines.push('10', x1.toFixed(3));
      lines.push('20', y1.toFixed(3));
      lines.push('30', '0.000');
      lines.push('11', x2.toFixed(3));
      lines.push('21', y2.toFixed(3));
      lines.push('31', '0.000');
    });

    // E. Grid Cross Ticks & Coordinate Labels
    const interval = config.gridInterval || 500;
    const tickLen = 12.0; // ft

    // Easting grid marks
    for (let x = eMin + interval; x < eMax; x += interval) {
      // Top tick
      lines.push('0', 'LINE', '8', 'GRID_TICKS', '10', x.toFixed(3), '20', (nMax - tickLen).toFixed(3), '30', '0.0', '11', x.toFixed(3), '21', nMax.toFixed(3), '31', '0.0');
      // Bottom tick
      lines.push('0', 'LINE', '8', 'GRID_TICKS', '10', x.toFixed(3), '20', nMin.toFixed(3), '30', '0.0', '11', x.toFixed(3), '21', (nMin + tickLen).toFixed(3), '31', '0.0');

      // Coordinate Label on South border
      lines.push('0', 'TEXT', '8', 'GRID_LABELS');
      lines.push('10', (x - 25).toFixed(3), '20', (nMin - 15).toFixed(3), '30', '0.0', '40', '4.5');
      lines.push('1', `E ${x.toLocaleString()}`);

      // Internal Intersection Cross Ticks
      for (let y = nMin + interval; y < nMax; y += interval) {
        // Horizontal tick
        lines.push('0', 'LINE', '8', 'GRID_TICKS', '10', (x - tickLen / 2).toFixed(3), '20', y.toFixed(3), '30', '0.0', '11', (x + tickLen / 2).toFixed(3), '21', y.toFixed(3), '31', '0.0');
        // Vertical tick
        lines.push('0', 'LINE', '8', 'GRID_TICKS', '10', x.toFixed(3), '20', (y - tickLen / 2).toFixed(3), '30', '0.0', '11', x.toFixed(3), '21', (y + tickLen / 2).toFixed(3), '31', '0.0');
      }
    }

    // Northing grid marks
    for (let y = nMin + interval; y < nMax; y += interval) {
      // Left tick
      lines.push('0', 'LINE', '8', 'GRID_TICKS', '10', eMin.toFixed(3), '20', y.toFixed(3), '30', '0.0', '11', (eMin + tickLen).toFixed(3), '21', y.toFixed(3), '31', '0.0');
      // Right tick
      lines.push('0', 'LINE', '8', 'GRID_TICKS', '10', (eMax - tickLen).toFixed(3), '20', y.toFixed(3), '30', '0.0', '11', eMax.toFixed(3), '21', y.toFixed(3), '31', '0.0');

      // Coordinate Label on West border
      lines.push('0', 'TEXT', '8', 'GRID_LABELS');
      lines.push('10', (eMin - 70).toFixed(3), '20', y.toFixed(3), '30', '0.0', '40', '4.5');
      lines.push('1', `N ${y.toLocaleString()}`);
    }
  }

  // F. Parcel Area Annotation at Centroid
  if (beacons.length >= 3) {
    const avgE = beacons.reduce((sum, b) => sum + b.eastingFt, 0) / beacons.length;
    const avgN = beacons.reduce((sum, b) => sum + b.northingFt, 0) / beacons.length;

    const areaText = areaStats
      ? `AREA = ${areaStats.acres.toFixed(2)} ACRES (${areaStats.hectares.toFixed(2)} HA)`
      : `PARCEL BOUNDARY`;

    lines.push('0', 'TEXT');
    lines.push('8', 'PARCEL_AREA');
    lines.push('10', avgE.toFixed(3));
    lines.push('20', avgN.toFixed(3));
    lines.push('30', '0.000');
    lines.push('40', '6.5');
    lines.push('1', areaText);
  }

  // G. Statutory Title Block (Placed below south neatline)
  const titleY = (config.northingMin || 0) - 50;
  const titleX = config.eastingMin || 0;

  lines.push('0', 'TEXT', '8', 'TITLE_BLOCK', '10', titleX.toFixed(3), '20', titleY.toFixed(3), '30', '0.0', '40', '9.0', '1', config.title || 'PLAN OF LAND');
  lines.push('0', 'TEXT', '8', 'TITLE_BLOCK', '10', titleX.toFixed(3), '20', (titleY - 14).toFixed(3), '30', '0.0', '40', '5.5', '1', `CLIENT: ${config.clientNames || 'N/A'}`);
  lines.push('0', 'TEXT', '8', 'TITLE_BLOCK', '10', titleX.toFixed(3), '20', (titleY - 24).toFixed(3), '30', '0.0', '40', '5.0', '1', `LOCALITY: ${config.locality || ''} | DISTRICT: ${config.district || ''} | REGION: ${config.region || ''}`);
  lines.push('0', 'TEXT', '8', 'TITLE_BLOCK', '10', titleX.toFixed(3), '20', (titleY - 34).toFixed(3), '30', '0.0', '40', '5.0', '1', `SCALE: 1 : ${(config.scaleRatio || 2500).toLocaleString()} | GRID: GHANA NATIONAL GRID (EPSG:2136)`);
  lines.push('0', 'TEXT', '8', 'TITLE_BLOCK', '10', titleX.toFixed(3), '20', (titleY - 44).toFixed(3), '30', '0.0', '40', '5.0', '1', `SURVEYOR: ${config.surveyorName || ''} (${config.surveyorLicenseNo || ''}) | DATE: ${config.surveyDate || ''}`);

  // H. Schedule Table (Placed to the right of east neatline)
  if (boundarySchedule && boundarySchedule.length > 0) {
    const tableX = (config.eastingMax || 0) + 30;
    let tableY = config.northingMax || 0;

    lines.push('0', 'TEXT', '8', 'SCHEDULE_TABLE', '10', tableX.toFixed(3), '20', tableY.toFixed(3), '30', '0.0', '40', '6.0', '1', 'BOUNDARY & COORDINATES SCHEDULE');
    tableY -= 12;

    lines.push('0', 'TEXT', '8', 'SCHEDULE_TABLE', '10', tableX.toFixed(3), '20', tableY.toFixed(3), '30', '0.0', '40', '4.5', '1', 'BEACON         NORTHING (X)    EASTING (Y)     BEARING      DISTANCE');
    tableY -= 10;

    boundarySchedule.forEach((row) => {
      const lineStr = `${row.beaconFrom.padEnd(14)} ${row.northingX.toFixed(2).padStart(12)}  ${row.eastingY.toFixed(2).padStart(12)}   ${String(row.bearingDeg).padStart(3)}°${String(row.bearingMin).padStart(2)}'   ${row.distanceFt.toFixed(1)}'`;
      lines.push('0', 'TEXT', '8', 'SCHEDULE_TABLE', '10', tableX.toFixed(3), '20', tableY.toFixed(3), '30', '0.0', '40', '4.0', '1', lineStr);
      tableY -= 7;
    });
  }

  lines.push('0', 'ENDSEC');
  lines.push('0', 'EOF');

  return lines.join('\n');
}

/**
 * Downloads the Cadastral Plan as a standard AutoCAD ASCII DXF file.
 */
export function downloadCadastralDXF(
  config: CadastralPlanConfig,
  areaStats?: CadastralAreaStats,
  boundarySchedule?: CadastralBoundaryScheduleRow[],
  customFilename?: string
): string {
  const dxfContent = exportCadastralPlanToDXF(config, areaStats, boundarySchedule);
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
 * Downloads the Cadastral Plan drawing formatted for AutoCAD DWG workflows.
 * In browser CAD environments, ASCII DXF is AutoCAD's universal drawing interchange
 * standard, directly openable in AutoCAD 2000-2026, Civil 3D, and MicroStation,
 * and convertible with 1-click 'SAVEAS' to binary .DWG.
 */
export function downloadCadastralDWG(
  config: CadastralPlanConfig,
  areaStats?: CadastralAreaStats,
  boundarySchedule?: CadastralBoundaryScheduleRow[],
  customFilename?: string
): string {
  // DXF is the open standard representation of the DWG drawing database
  const dxfContent = exportCadastralPlanToDXF(config, areaStats, boundarySchedule);
  const blob = new Blob([dxfContent], { type: 'application/octet-stream;charset=utf-8' });
  const filename =
    customFilename ||
    `Cadastral_Plan_${(config.locality || 'Site').replace(/[^a-zA-Z0-9_-]/g, '_')}_AutoCAD.dxf`;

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
