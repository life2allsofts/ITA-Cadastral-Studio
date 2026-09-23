import { CadProject, CadBeacon, CadLine, CadParcel, CadAnnotation } from '../types/cadSurveyTypes';
import { calculateBearingAndDistance } from './cadastralPlan';

/**
 * Generate standard AutoCAD ASCII DXF string from a CadProject in Ghana Grid EPSG:2136 coordinates.
 * In v3.2.4, control stations and tie lines are excluded by default to keep drawing extents tight.
 */
export function exportProjectToDXF(
  project: CadProject,
  options?: { includeControlPoints?: boolean }
): string {
  const includeControl = options?.includeControlPoints ?? false;
  const lines: string[] = [];

  // DXF Header
  lines.push('0', 'SECTION', '2', 'HEADER');
  lines.push('9', '$ACADVER', '1', 'AC1009'); // AutoCAD R12 / R2000 compatibility
  lines.push('9', '$INSUNITS', '70', '2'); // 2 = Feet (Survey Feet)
  lines.push('0', 'ENDSEC');

  // DXF Tables & Layers definition
  lines.push('0', 'SECTION', '2', 'TABLES');
  lines.push('0', 'TABLE', '2', 'LAYER', '70', '7');

  const layerDefs = [
    { name: '0', color: 7 },
    { name: 'SURVEY_BOUNDARY', color: 1 }, // Red
    { name: 'BEACONS', color: 3 }, // Green
    { name: 'BEACON_LABELS', color: 7 }, // White
    { name: 'BEARINGS_DISTANCES', color: 4 }, // Cyan
    { name: 'GRID_NET', color: 8 }, // Dark Grey
    { name: 'SETBACKS_BUFFERS', color: 5 }, // Blue
    { name: 'TITLE_BLOCK', color: 2 }, // Yellow
  ];

  for (const l of layerDefs) {
    lines.push('0', 'LAYER', '2', l.name, '70', '0', '62', l.color.toString(), '6', 'CONTINUOUS');
  }

  lines.push('0', 'ENDTAB');
  lines.push('0', 'ENDSEC');

  // DXF Entities
  lines.push('0', 'SECTION', '2', 'ENTITIES');

  // 1. Export Beacons as POINT & TEXT
  const exportedBeacons = includeControl
    ? project.beacons
    : project.beacons.filter((b) => !b.isControl && b.beaconType !== 'control_station');

  exportedBeacons.forEach((b) => {
    // Point entity
    lines.push('0', 'POINT');
    lines.push('8', 'BEACONS');
    lines.push('10', b.eastingFt.toFixed(3)); // X
    lines.push('20', b.northingFt.toFixed(3)); // Y
    lines.push('30', (b.elevationM || 0).toFixed(3)); // Z

    // Text Label entity
    lines.push('0', 'TEXT');
    lines.push('8', 'BEACON_LABELS');
    lines.push('10', (b.eastingFt + 5).toFixed(3)); // X with slight offset
    lines.push('20', (b.northingFt + 5).toFixed(3)); // Y with slight offset
    lines.push('30', (b.elevationM || 0).toFixed(3));
    lines.push('40', '8.0'); // Text Height (feet)
    lines.push('1', b.name);
  });

  // 2. Export Parcels as Polyline / Boundary Lines
  project.parcels.forEach((parcel) => {
    const parcelBeacons = parcel.beaconIds
      .map((id) => project.beacons.find((b) => b.id === id))
      .filter(Boolean) as CadBeacon[];

    if (parcelBeacons.length >= 2) {
      const n = parcelBeacons.length;
      for (let i = 0; i < n; i++) {
        const cur = parcelBeacons[i];
        const next = parcelBeacons[(i + 1) % n];

        // LINE Entity
        lines.push('0', 'LINE');
        lines.push('8', 'SURVEY_BOUNDARY');
        lines.push('10', cur.eastingFt.toFixed(3));
        lines.push('20', cur.northingFt.toFixed(3));
        lines.push('30', '0.0');
        lines.push('11', next.eastingFt.toFixed(3));
        lines.push('21', next.northingFt.toFixed(3));
        lines.push('31', '0.0');

        // Bearing and Distance annotation along the midpoint
        const midE = (cur.eastingFt + next.eastingFt) / 2;
        const midN = (cur.northingFt + next.northingFt) / 2;
        const { bearingFormatted, distanceFt } = calculateBearingAndDistance(
          cur.eastingFt,
          cur.northingFt,
          next.eastingFt,
          next.northingFt
        );

        lines.push('0', 'TEXT');
        lines.push('8', 'BEARINGS_DISTANCES');
        lines.push('10', midE.toFixed(3));
        lines.push('20', midN.toFixed(3));
        lines.push('30', '0.0');
        lines.push('40', '5.5'); // text size
        lines.push('1', `${bearingFormatted} | ${distanceFt.toFixed(1)}'`);
      }
    }
  });

  // 3. Export standalone Lines
  const exportedLines = includeControl
    ? project.lines
    : project.lines.filter((l) => l.lineType !== 'tie_line');

  exportedLines.forEach((line) => {
    lines.push('0', 'LINE');
    lines.push('8', line.lineType === 'offset_setback' ? 'SETBACKS_BUFFERS' : 'SURVEY_BOUNDARY');
    lines.push('10', line.startEasting.toFixed(3));
    lines.push('20', line.startNorthing.toFixed(3));
    lines.push('30', '0.0');
    lines.push('11', line.endEasting.toFixed(3));
    lines.push('21', line.endNorthing.toFixed(3));
    lines.push('31', '0.0');
  });

  // 4. Export Custom Annotations
  project.annotations.forEach((ann) => {
    lines.push('0', 'TEXT');
    lines.push('8', 'TITLE_BLOCK');
    lines.push('10', ann.eastingFt.toFixed(3));
    lines.push('20', ann.northingFt.toFixed(3));
    lines.push('30', '0.0');
    lines.push('40', (ann.fontSizePx || 12).toFixed(1));
    lines.push('1', ann.text);
    if (ann.rotationDeg) {
      lines.push('50', ann.rotationDeg.toFixed(1));
    }
  });

  lines.push('0', 'ENDSEC');
  lines.push('0', 'EOF');

  return lines.join('\n');
}

/**
 * Parse an uploaded ASCII DXF file into Beacons, Lines, and Annotations
 */
export function parseDXFFile(dxfContent: string): {
  beacons: Partial<CadBeacon>[];
  lines: Partial<CadLine>[];
  annotations: Partial<CadAnnotation>[];
} {
  const rawLines = dxfContent.split(/\r?\n/).map((l) => l.trim());
  const beacons: Partial<CadBeacon>[] = [];
  const lines: Partial<CadLine>[] = [];
  const annotations: Partial<CadAnnotation>[] = [];

  let i = 0;
  let beaconCount = 1;

  while (i < rawLines.length) {
    if (rawLines[i] === '0') {
      const entityType = rawLines[i + 1];

      // Parse POINT entity
      if (entityType === 'POINT') {
        let x = 0, y = 0, z = 0;
        let layer = '0';
        i += 2;
        while (i < rawLines.length && rawLines[i] !== '0') {
          const code = rawLines[i];
          const val = rawLines[i + 1];
          if (code === '8') layer = val;
          else if (code === '10') x = parseFloat(val) || 0;
          else if (code === '20') y = parseFloat(val) || 0;
          else if (code === '30') z = parseFloat(val) || 0;
          i += 2;
        }
        beacons.push({
          id: `dxf_pt_${beacons.length + 1}`,
          name: `P${beaconCount++}`,
          eastingFt: x,
          northingFt: y,
          elevationM: z,
          beaconType: 'concrete_pillar',
        });
        continue;
      }

      // Parse LINE entity
      if (entityType === 'LINE') {
        let x1 = 0, y1 = 0, x2 = 0, y2 = 0;
        let layer = '0';
        i += 2;
        while (i < rawLines.length && rawLines[i] !== '0') {
          const code = rawLines[i];
          const val = rawLines[i + 1];
          if (code === '8') layer = val;
          else if (code === '10') x1 = parseFloat(val) || 0;
          else if (code === '20') y1 = parseFloat(val) || 0;
          else if (code === '11') x2 = parseFloat(val) || 0;
          else if (code === '21') y2 = parseFloat(val) || 0;
          i += 2;
        }
        const dist = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
        lines.push({
          id: `dxf_line_${lines.length + 1}`,
          startEasting: x1,
          startNorthing: y1,
          endEasting: x2,
          endNorthing: y2,
          distanceFt: Math.round(dist * 100) / 100,
          lineType: 'boundary',
        });
        continue;
      }

      // Parse TEXT entity
      if (entityType === 'TEXT') {
        let x = 0, y = 0;
        let text = '';
        i += 2;
        while (i < rawLines.length && rawLines[i] !== '0') {
          const code = rawLines[i];
          const val = rawLines[i + 1];
          if (code === '1') text = val;
          else if (code === '10') x = parseFloat(val) || 0;
          else if (code === '20') y = parseFloat(val) || 0;
          i += 2;
        }
        if (text) {
          annotations.push({
            id: `dxf_txt_${annotations.length + 1}`,
            text,
            eastingFt: x,
            northingFt: y,
            fontSizePx: 12,
          });
        }
        continue;
      }
    }
    i++;
  }

  return { beacons, lines, annotations };
}
