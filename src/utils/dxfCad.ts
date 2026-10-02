import { CadProject, CadBeacon, CadLine, CadParcel, CadAnnotation } from '../types/cadSurveyTypes';
import { calculateBearingAndDistance, calculateParcelArea } from './cadastralPlan';
import { DwgReader } from '@node-projects/acad-ts';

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

  const exportedBeacons = includeControl
    ? project.beacons
    : project.beacons.filter((b) => !b.isControl && b.beaconType !== 'control_station');

  let minE = Infinity, maxE = -Infinity, minN = Infinity, maxN = -Infinity;
  for (const b of exportedBeacons) {
    if (b.eastingFt < minE) minE = b.eastingFt;
    if (b.eastingFt > maxE) maxE = b.eastingFt;
    if (b.northingFt < minN) minN = b.northingFt;
    if (b.northingFt > maxN) maxN = b.northingFt;
  }
  if (!Number.isFinite(minE)) {
    minE = 1311000; maxE = 1312000;
    minN = 390000; maxN = 391000;
  }
  const extMinX = minE - 50;
  const extMinY = minN - 50;
  const extMaxX = maxE + 50;
  const extMaxY = maxN + 50;
  const centerX = (extMinX + extMaxX) / 2;
  const centerY = (extMinY + extMaxY) / 2;
  const spanX = Math.max(10, extMaxX - extMinX);
  const spanY = Math.max(10, extMaxY - extMinY);
  const viewHeight = spanY * 1.15;
  const aspectRatio = spanX / (spanY || 1);

  // DXF Header
  lines.push('0', 'SECTION', '2', 'HEADER');
  lines.push('9', '$ACADVER', '1', 'AC1009'); // AutoCAD R12 / R2000 compatibility
  lines.push('9', '$INSUNITS', '70', '2'); // 2 = Feet (Survey Feet)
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

  // DXF Tables & Layers definition
  lines.push('0', 'SECTION', '2', 'TABLES');

  // Viewports Table (Active Viewport - opens directly framed on the layout)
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
 * Parse an uploaded ASCII DXF file into Beacons, Lines, and Annotations.
 * Handles POINT, CIRCLE, LINE, LWPOLYLINE, POLYLINE, TEXT, and MTEXT entities.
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
  const beaconMap = new Map<string, Partial<CadBeacon>>();

  let i = 0;
  let beaconCount = 1;

  while (i < rawLines.length) {
    if (rawLines[i] === '0') {
      const entityType = rawLines[i + 1];

      // 1. POINT entity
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
        const key = `${Math.round(x * 10)},${Math.round(y * 10)}`;
        if (!beaconMap.has(key)) {
          const b: Partial<CadBeacon> = {
            id: `dxf_pt_${beacons.length + 1}`,
            name: `P${beaconCount++}`,
            eastingFt: x,
            northingFt: y,
            elevationM: z,
            beaconType: 'concrete_pillar',
          };
          beacons.push(b);
          beaconMap.set(key, b);
        }
        continue;
      }

      // 2. CIRCLE entity (Survey Beacons / Markers in MapForge & AutoCAD)
      if (entityType === 'CIRCLE') {
        let cx = 0, cy = 0, cz = 0, radius = 0;
        let layer = '0';
        i += 2;
        while (i < rawLines.length && rawLines[i] !== '0') {
          const code = rawLines[i];
          const val = rawLines[i + 1];
          if (code === '8') layer = val;
          else if (code === '10') cx = parseFloat(val) || 0;
          else if (code === '20') cy = parseFloat(val) || 0;
          else if (code === '30') cz = parseFloat(val) || 0;
          else if (code === '40') radius = parseFloat(val) || 0;
          i += 2;
        }
        const key = `${Math.round(cx * 10)},${Math.round(cy * 10)}`;
        if (!beaconMap.has(key)) {
          const b: Partial<CadBeacon> = {
            id: `dxf_circle_${beacons.length + 1}`,
            name: `BP.${beaconCount++}`,
            eastingFt: cx,
            northingFt: cy,
            elevationM: cz,
            beaconType: 'concrete_pillar',
          };
          beacons.push(b);
          beaconMap.set(key, b);
        }
        continue;
      }

      // 3. LINE entity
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
        const dist = Math.hypot(x2 - x1, y2 - y1);
        lines.push({
          id: `dxf_line_${lines.length + 1}`,
          startEasting: x1,
          startNorthing: y1,
          endEasting: x2,
          endNorthing: y2,
          distanceFt: Math.round(dist * 100) / 100,
          lineType: layer === 'ROADS' ? 'offset_setback' : 'boundary',
        });
        continue;
      }

      // 4. LWPOLYLINE entity (Lightweight Polyline)
      if (entityType === 'LWPOLYLINE') {
        let layer = '0';
        let isClosed = false;
        const verts: { x: number; y: number }[] = [];
        let currX: number | null = null;
        i += 2;
        while (i < rawLines.length && rawLines[i] !== '0') {
          const code = rawLines[i];
          const val = rawLines[i + 1];
          if (code === '8') layer = val;
          else if (code === '70') {
            const flag = parseInt(val, 10) || 0;
            if ((flag & 1) === 1) isClosed = true;
          } else if (code === '10') {
            currX = parseFloat(val) || 0;
          } else if (code === '20' && currX !== null) {
            const currY = parseFloat(val) || 0;
            verts.push({ x: currX, y: currY });
            currX = null;
          }
          i += 2;
        }

        for (let v = 0; v < verts.length - 1; v++) {
          const p1 = verts[v];
          const p2 = verts[v + 1];
          const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          lines.push({
            id: `dxf_poly_l_${lines.length + 1}`,
            startEasting: p1.x,
            startNorthing: p1.y,
            endEasting: p2.x,
            endNorthing: p2.y,
            distanceFt: Math.round(dist * 100) / 100,
            lineType: layer === 'ROADS' ? 'offset_setback' : 'boundary',
          });
        }
        if (isClosed && verts.length >= 3) {
          const p1 = verts[verts.length - 1];
          const p2 = verts[0];
          const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          lines.push({
            id: `dxf_poly_l_${lines.length + 1}`,
            startEasting: p1.x,
            startNorthing: p1.y,
            endEasting: p2.x,
            endNorthing: p2.y,
            distanceFt: Math.round(dist * 100) / 100,
            lineType: layer === 'ROADS' ? 'offset_setback' : 'boundary',
          });
        }
        continue;
      }

      // 5. TEXT / MTEXT entities
      if (entityType === 'TEXT' || entityType === 'MTEXT') {
        let x = 0, y = 0, height = 12, rot = 0;
        let text = '';
        let layer = '0';
        i += 2;
        while (i < rawLines.length && rawLines[i] !== '0') {
          const code = rawLines[i];
          const val = rawLines[i + 1];
          if (code === '8') layer = val;
          else if (code === '1') text = val;
          else if (code === '10') x = parseFloat(val) || 0;
          else if (code === '20') y = parseFloat(val) || 0;
          else if (code === '40') height = parseFloat(val) || 12;
          else if (code === '50') rot = parseFloat(val) || 0;
          i += 2;
        }
        if (text) {
          const cleanText = text.replace(/\\P/g, ' ').replace(/\\[a-zA-Z0-9]+;?/g, '').trim();
          annotations.push({
            id: `dxf_txt_${annotations.length + 1}`,
            text: cleanText,
            eastingFt: x,
            northingFt: y,
            fontSizePx: Math.max(9, Math.round(height)),
            rotationDeg: rot,
          });
        }
        continue;
      }
    }
    i++;
  }

  // Match beacon labels with nearby beacons
  annotations.forEach((ann) => {
    let closestBeacon: Partial<CadBeacon> | null = null;
    let minDist = 45; // ft search radius
    for (const b of beacons) {
      if (b.eastingFt !== undefined && b.northingFt !== undefined) {
        const d = Math.hypot(b.eastingFt - ann.eastingFt!, b.northingFt - ann.northingFt!);
        if (d < minDist) {
          minDist = d;
          closestBeacon = b;
        }
      }
    }
    if (closestBeacon && ann.text && !ann.text.includes('\n') && ann.text.length < 30) {
      closestBeacon.name = ann.text;
    }
  });

  return { beacons, lines, annotations };
}

/**
 * Parse a binary AutoCAD DWG buffer using DwgReader
 */
export function parseDWGFile(buffer: ArrayBuffer): {
  beacons: Partial<CadBeacon>[];
  lines: Partial<CadLine>[];
  annotations: Partial<CadAnnotation>[];
} {
  const beacons: Partial<CadBeacon>[] = [];
  const lines: Partial<CadLine>[] = [];
  const annotations: Partial<CadAnnotation>[] = [];
  const beaconMap = new Map<string, Partial<CadBeacon>>();

  try {
    const doc = DwgReader.readFromStream(buffer);
    if (!doc || !doc.entities) return { beacons, lines, annotations };

    let beaconCount = 1;

    for (const entity of doc.entities) {
      const typeName = entity.constructor?.name || (entity as any).type || '';
      const layer = (entity as any).layer?.name || (entity as any).layer || '0';

      if (typeName === 'Line' || (entity as any).startPoint) {
        const sp = (entity as any).startPoint;
        const ep = (entity as any).endPoint;
        if (sp && ep) {
          const x1 = sp.x || 0;
          const y1 = sp.y || 0;
          const x2 = ep.x || 0;
          const y2 = ep.y || 0;
          const dist = Math.hypot(x2 - x1, y2 - y1);
          lines.push({
            id: `dwg_line_${lines.length + 1}`,
            startEasting: x1,
            startNorthing: y1,
            endEasting: x2,
            endNorthing: y2,
            distanceFt: Math.round(dist * 100) / 100,
            lineType: layer === 'ROADS' ? 'offset_setback' : 'boundary',
          });
        }
      } else if (typeName === 'Circle' || (entity as any).center) {
        const c = (entity as any).center;
        if (c) {
          const x = c.x || 0;
          const y = c.y || 0;
          const key = `${Math.round(x * 10)},${Math.round(y * 10)}`;
          if (!beaconMap.has(key)) {
            const b: Partial<CadBeacon> = {
              id: `dwg_b_${beacons.length + 1}`,
              name: `P${beaconCount++}`,
              eastingFt: x,
              northingFt: y,
              elevationM: c.z || 0,
              beaconType: 'concrete_pillar',
            };
            beacons.push(b);
            beaconMap.set(key, b);
          }
        }
      } else if (typeName === 'Point' || (entity as any).location) {
        const p = (entity as any).location || entity;
        const x = p.x || 0;
        const y = p.y || 0;
        beacons.push({
          id: `dwg_pt_${beacons.length + 1}`,
          name: `P${beaconCount++}`,
          eastingFt: x,
          northingFt: y,
          elevationM: p.z || 0,
          beaconType: 'concrete_pillar',
        });
      } else if (typeName === 'TextEntity' || typeName === 'MText' || (entity as any).value !== undefined) {
        const t = (entity as any).value || (entity as any).text || '';
        const ip = (entity as any).insertionPoint || (entity as any).center || { x: 0, y: 0 };
        if (t) {
          const cleanText = String(t).replace(/\\P/g, ' ').replace(/\\[a-zA-Z0-9]+;?/g, '').trim();
          annotations.push({
            id: `dwg_txt_${annotations.length + 1}`,
            text: cleanText,
            eastingFt: ip.x || 0,
            northingFt: ip.y || 0,
            fontSizePx: (entity as any).height || 12,
          });
        }
      } else if (typeName === 'LwPolyline' || (entity as any).vertexes || (entity as any).vertices) {
        const verts = (entity as any).vertexes || (entity as any).vertices || [];
        for (let v = 0; v < verts.length - 1; v++) {
          const p1 = verts[v];
          const p2 = verts[v + 1];
          const x1 = p1.x || p1[0] || 0;
          const y1 = p1.y || p1[1] || 0;
          const x2 = p2.x || p2[0] || 0;
          const y2 = p2.y || p2[1] || 0;
          const dist = Math.hypot(x2 - x1, y2 - y1);
          lines.push({
            id: `dwg_poly_l_${lines.length + 1}`,
            startEasting: x1,
            startNorthing: y1,
            endEasting: x2,
            endNorthing: y2,
            distanceFt: Math.round(dist * 100) / 100,
            lineType: 'boundary',
          });
        }
        if ((entity as any).isClosed && verts.length >= 3) {
          const p1 = verts[verts.length - 1];
          const p2 = verts[0];
          const x1 = p1.x || p1[0] || 0;
          const y1 = p1.y || p1[1] || 0;
          const x2 = p2.x || p2[0] || 0;
          const y2 = p2.y || p2[1] || 0;
          lines.push({
            id: `dwg_poly_l_${lines.length + 1}`,
            startEasting: x1,
            startNorthing: y1,
            endEasting: x2,
            endNorthing: y2,
            distanceFt: Math.round(Math.hypot(x2 - x1, y2 - y1) * 100) / 100,
            lineType: 'boundary',
          });
        }
      }
    }

    // Match beacon labels with nearby beacons
    annotations.forEach((ann) => {
      let closestBeacon: Partial<CadBeacon> | null = null;
      let minDist = 40;
      for (const b of beacons) {
        if (b.eastingFt !== undefined && b.northingFt !== undefined) {
          const d = Math.hypot(b.eastingFt - ann.eastingFt!, b.northingFt - ann.northingFt!);
          if (d < minDist) {
            minDist = d;
            closestBeacon = b;
          }
        }
      }
      if (closestBeacon && ann.text && !closestBeacon.name?.startsWith('SGGA') && !closestBeacon.name?.includes('/')) {
        closestBeacon.name = ann.text;
      }
    });
  } catch (err) {
    console.warn('Failed parsing DWG file stream:', err);
  }

  return { beacons, lines, annotations };
}
