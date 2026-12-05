import { CadProject, CadBeacon, CadLine, CadLineType, CadParcel, CadAnnotation } from '../types/cadSurveyTypes';
import { calculateBearingAndDistance, calculateParcelArea } from './cadastralPlan';
import {
  DwgReader,
  CadDocument,
  ACadVersion,
  Point as AcadPoint,
  Line as AcadLine,
  MText as AcadMText,
  Layer as AcadLayer,
  Color as AcadColor,
  TextStyle as AcadTextStyle,
  XYZ,
  XY,
  AttachmentPointType,
  DrawingDirectionType,
  UnitsType,
  MeasurementUnits,
} from '@node-projects/acad-ts';
import { serializeCadDocumentToAutoCadDxf } from './autocadDxfSerializer';

function formatDxfMTextString(text: string): string {
  return text
    .replace(/Â°/g, '%%d')
    .replace(/°/g, '%%d')
    .replace(/\r?\n/g, '\\P');
}

/**
 * Generate standard AutoCAD ASCII DXF (AC1015 / AutoCAD 2000+) string from a CadProject in Ghana Grid EPSG:2136 coordinates.
 * Control stations and tie lines are excluded by default to keep drawing extents tight.
 */
export function exportProjectToDXF(
  project: CadProject,
  options?: { includeControlPoints?: boolean }
): string {
  const includeControl = options?.includeControlPoints ?? false;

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

  const doc = new CadDocument();
  doc.header.version = ACadVersion.AC1015;
  doc.header.showModelSpace = true;
  doc.header.tileModeEnabled = true;
  doc.header.insUnits = UnitsType.Feet;
  doc.header.measurementUnits = MeasurementUnits.English;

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

  const layerDefs = [
    { name: '0', color: 7 },
    { name: 'SURVEY_BOUNDARY', color: 1 }, // Red
    { name: 'BEACONS', color: 3 }, // Green
    { name: 'BEACON_LABELS', color: 7 }, // White
    { name: 'BEARINGS_DISTANCES', color: 4 }, // Cyan
    { name: 'GRID_NET', color: 8 }, // Dark Grey
    { name: 'SETBACKS_BUFFERS', color: 5 }, // Blue
    { name: 'TITLE_BLOCK', color: 2 }, // Yellow
    { name: 'PLAN_DATA_TABLE', color: 7 }, // White
    { name: 'GRID_LABELS', color: 7 }, // White
  ];

  const layerMap = new Map<string, AcadLayer>();
  for (const l of layerDefs) {
    if (l.name === '0') {
      const lyr0 = doc.layers.tryGetValue('0');
      if (lyr0) {
        lyr0.color = new AcadColor(l.color);
        layerMap.set('0', lyr0);
      }
      continue;
    }
    const lyr = new AcadLayer();
    lyr.name = l.name;
    lyr.color = new AcadColor(l.color);
    doc.layers.add(lyr);
    layerMap.set(l.name, lyr);
  }

  const addMText = (
    text: string,
    x: number,
    y: number,
    z: number,
    height: number,
    layerName: string,
    rotationDeg: number = 0,
    attachment: AttachmentPointType = AttachmentPointType.TopLeft
  ) => {
    if (!text || text.trim() === '') return;
    const mtext = new AcadMText(formatDxfMTextString(text));
    mtext.insertPoint = new XYZ(x, y, z);
    mtext.height = Math.max(0.2, height);
    mtext.attachmentPoint = attachment;
    mtext.drawingDirection = DrawingDirectionType.LeftToRight;
    mtext.rotation = ((rotationDeg % 360) * Math.PI) / 180;
    if (stdStyle) mtext.style = stdStyle;
    const lyr = layerMap.get(layerName);
    if (lyr) mtext.layer = lyr;
    doc.modelSpace.entities.add(mtext);
  };

  // 1. Export Beacons as POINT & MTEXT
  exportedBeacons.forEach((b) => {
    const pt = new AcadPoint(new XYZ(b.eastingFt, b.northingFt, b.elevationM || 0));
    const beaconsLyr = layerMap.get('BEACONS');
    if (beaconsLyr) pt.layer = beaconsLyr;
    doc.modelSpace.entities.add(pt);

    addMText(
      b.name,
      b.eastingFt + 5,
      b.northingFt + 5,
      b.elevationM || 0,
      8.0,
      'BEACON_LABELS',
      0,
      AttachmentPointType.TopLeft
    );
  });

  // 2. Export Parcels as Boundary Lines & Bearing/Distance MTEXT
  project.parcels.forEach((parcel) => {
    const parcelBeacons = parcel.beaconIds
      .map((id) => project.beacons.find((b) => b.id === id))
      .filter(Boolean) as CadBeacon[];

    if (parcelBeacons.length >= 2) {
      const n = parcelBeacons.length;
      for (let i = 0; i < n; i++) {
        const cur = parcelBeacons[i];
        const next = parcelBeacons[(i + 1) % n];

        const line = new AcadLine(
          new XYZ(cur.eastingFt, cur.northingFt, 0),
          new XYZ(next.eastingFt, next.northingFt, 0)
        );
        const boundaryLyr = layerMap.get('SURVEY_BOUNDARY');
        if (boundaryLyr) line.layer = boundaryLyr;
        doc.modelSpace.entities.add(line);

        const midE = (cur.eastingFt + next.eastingFt) / 2;
        const midN = (cur.northingFt + next.northingFt) / 2;
        const { bearingFormatted, distanceFt } = calculateBearingAndDistance(
          cur.eastingFt,
          cur.northingFt,
          next.eastingFt,
          next.northingFt
        );

        addMText(
          `${bearingFormatted} | ${distanceFt.toFixed(1)}'`,
          midE,
          midN,
          0,
          5.5,
          'BEARINGS_DISTANCES',
          0,
          AttachmentPointType.MiddleCenter
        );
      }
    }
  });

  // 3. Export standalone Lines
  const exportedLines = includeControl
    ? project.lines
    : project.lines.filter((l) => l.lineType !== 'tie_line');

  exportedLines.forEach((line) => {
    const acadLine = new AcadLine(
      new XYZ(line.startEasting, line.startNorthing, 0),
      new XYZ(line.endEasting, line.endNorthing, 0)
    );
    const lyrName = line.lineType === 'offset_setback' ? 'SETBACKS_BUFFERS' : 'SURVEY_BOUNDARY';
    const lyr = layerMap.get(lyrName);
    if (lyr) acadLine.layer = lyr;
    doc.modelSpace.entities.add(acadLine);
  });

  // 4. Export Custom Annotations as MTEXT
  project.annotations.forEach((ann) => {
    addMText(
      ann.text,
      ann.eastingFt,
      ann.northingFt,
      0,
      ann.fontSizePx || 12,
      'TITLE_BLOCK',
      ann.rotationDeg || 0,
      AttachmentPointType.TopLeft
    );
  });

  return serializeCadDocumentToAutoCadDxf(doc, {
    minX: extMinX,
    minY: extMinY,
    maxX: extMaxX,
    maxY: extMaxY,
  });
}

/**
 * Parse an uploaded ASCII DXF file into Beacons, Lines, and Annotations.
 * Handles POINT, CIRCLE, LINE, LWPOLYLINE, POLYLINE, TEXT, and MTEXT entities.
 */
const ACI_COLORS: Record<number, string> = {
  1: '#ef4444', // Red
  2: '#eab308', // Yellow
  3: '#22c55e', // Green
  4: '#06b6d4', // Cyan
  5: '#3b82f6', // Blue
  6: '#d946ef', // Magenta
  7: '#f8fafc', // White
  8: '#94a3b8', // Gray
  9: '#cbd5e1', // Light Gray
};

export const getDxfColor = (layerName: string, colorCode?: number): string => {
  if (colorCode && ACI_COLORS[colorCode]) return ACI_COLORS[colorCode];
  const upper = (layerName || '').toUpperCase();
  if (upper.includes('ROAD') || upper.includes('STREET')) return '#38bdf8';
  if (upper.includes('PARCEL') || upper.includes('BOUNDARY')) return '#ec4899';
  if (upper.includes('BORDER') || upper.includes('FRAME') || upper.includes('NEATLINE')) return '#f59e0b';
  if (upper.includes('GRID') || upper.includes('TABLE') || upper.includes('SCHEDULE')) return '#64748b';
  if (upper.includes('TEXT') || upper.includes('LABEL') || upper.includes('NOTE')) return '#e2e8f0';
  return '#cbd5e1';
};

const getLineTypeFromLayer = (layerName: string): CadLineType => {
  const upper = (layerName || '').toUpperCase();
  if (upper.includes('PARCEL') || upper === 'BOUNDARY' || upper.includes('PROP_LINE')) return 'boundary';
  if (upper.includes('ROAD') || upper.includes('STREET') || upper.includes('LANE') || upper.includes('WAY')) return 'offset_setback';
  if (upper.includes('TRAVERSE')) return 'traverse';
  if (upper.includes('TIE')) return 'tie_line';
  if (upper.includes('BORDER') || upper.includes('NEATLINE') || upper.includes('FRAME')) return 'sheet_border';
  if (upper.includes('TABLE') || upper.includes('SCHEDULE') || upper.includes('GRID') || upper.includes('HEADER') || upper.includes('FOOTER')) return 'drawing';
  return 'drawing';
};

export const cleanDxfText = (raw: string): string => {
  if (!raw) return '';
  return raw
    .replace(/\\P/gi, '\n') // MTEXT line breaks
    .replace(/\\A[0-9];?/gi, '') // Alignment
    .replace(/\\C[0-9]+;?/gi, '') // Color
    .replace(/\\H[0-9.]+x?;?/gi, '') // Height
    .replace(/\\W[0-9.]+;?/gi, '') // Width
    .replace(/\\T[0-9.]+;?/gi, '') // Tracking
    .replace(/\\Q[-0-9.]+;?/gi, '') // Oblique
    .replace(/\\f[^;]+;/gi, '') // Font \fArial|b0|i0...;
    .replace(/\\F[^;]+;/gi, '')
    .replace(/\\S[^;^]+(\^|#|\/)[^;]*;/gi, '') // Stacking fractions
    .replace(/[{}]/g, '') // Brackets
    .replace(/\\~/g, ' ') // Non-breaking space
    .trim();
};

export function parseDXFFile(dxfContent: string): {
  beacons: Partial<CadBeacon>[];
  lines: Partial<CadLine>[];
  annotations: Partial<CadAnnotation>[];
} {
  const rawLines = dxfContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const beacons: Partial<CadBeacon>[] = [];
  const lines: Partial<CadLine>[] = [];
  const annotations: Partial<CadAnnotation>[] = [];
  const beaconMap = new Map<string, Partial<CadBeacon>>();

  const total = rawLines.length - (rawLines.length % 2);
  let i = 0;
  let beaconCount = 1;

  while (i < total) {
    const code = rawLines[i];
    const val = rawLines[i + 1];

    if (code === '0') {
      const entityType = val.toUpperCase();

      // 1. POINT entity
      if (entityType === 'POINT') {
        let x = 0, y = 0, z = 0;
        let layer = '0';
        let colorCode: number | undefined;
        i += 2;
        while (i < total && rawLines[i] !== '0') {
          const pCode = rawLines[i];
          const pVal = rawLines[i + 1];
          if (pCode === '8') layer = pVal;
          else if (pCode === '62') colorCode = parseInt(pVal, 10);
          else if (pCode === '10') x = parseFloat(pVal) || 0;
          else if (pCode === '20') y = parseFloat(pVal) || 0;
          else if (pCode === '30') z = parseFloat(pVal) || 0;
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
            beaconType: layer.toLowerCase().includes('control') ? 'control_station' : 'concrete_pillar',
          };
          beacons.push(b);
          beaconMap.set(key, b);
        }
        continue;
      }

      // 2. CIRCLE entity (Survey Beacons / Markers in ITA-Cadastral-Studio & AutoCAD)
      if (entityType === 'CIRCLE') {
        let cx = 0, cy = 0, cz = 0, radius = 0;
        let layer = '0';
        let colorCode: number | undefined;
        i += 2;
        while (i < total && rawLines[i] !== '0') {
          const pCode = rawLines[i];
          const pVal = rawLines[i + 1];
          if (pCode === '8') layer = pVal;
          else if (pCode === '62') colorCode = parseInt(pVal, 10);
          else if (pCode === '10') cx = parseFloat(pVal) || 0;
          else if (pCode === '20') cy = parseFloat(pVal) || 0;
          else if (pCode === '30') cz = parseFloat(pVal) || 0;
          else if (pCode === '40') radius = parseFloat(pVal) || 0;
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
        let colorCode: number | undefined;
        i += 2;
        while (i < total && rawLines[i] !== '0') {
          const pCode = rawLines[i];
          const pVal = rawLines[i + 1];
          if (pCode === '8') layer = pVal;
          else if (pCode === '62') colorCode = parseInt(pVal, 10);
          else if (pCode === '10') x1 = parseFloat(pVal) || 0;
          else if (pCode === '20') y1 = parseFloat(pVal) || 0;
          else if (pCode === '11') x2 = parseFloat(pVal) || 0;
          else if (pCode === '21') y2 = parseFloat(pVal) || 0;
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
          lineType: getLineTypeFromLayer(layer),
          layer: layer,
          color: getDxfColor(layer, colorCode),
        });
        continue;
      }

      // 4. LWPOLYLINE entity (Lightweight Polyline)
      if (entityType === 'LWPOLYLINE') {
        let layer = '0';
        let colorCode: number | undefined;
        let isClosed = false;
        const verts: { x: number; y: number }[] = [];
        let currX: number | null = null;
        i += 2;
        while (i < total && rawLines[i] !== '0') {
          const pCode = rawLines[i];
          const pVal = rawLines[i + 1];
          if (pCode === '8') layer = pVal;
          else if (pCode === '62') colorCode = parseInt(pVal, 10);
          else if (pCode === '70') {
            const flag = parseInt(pVal, 10) || 0;
            if ((flag & 1) === 1) isClosed = true;
          } else if (pCode === '10') {
            currX = parseFloat(pVal) || 0;
          } else if (pCode === '20' && currX !== null) {
            const currY = parseFloat(pVal) || 0;
            verts.push({ x: currX, y: currY });
            currX = null;
          }
          i += 2;
        }

        const polyColor = getDxfColor(layer, colorCode);
        const polyType = getLineTypeFromLayer(layer);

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
            lineType: polyType,
            layer: layer,
            color: polyColor,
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
            lineType: polyType,
            layer: layer,
            color: polyColor,
          });
        }
        continue;
      }

      // 5. TEXT / MTEXT entities
      if (entityType === 'TEXT' || entityType === 'MTEXT') {
        let x = 0, y = 0, height = 12, rot = 0;
        let alignX = 0, alignY = 0;
        let hasAlign = false;
        const textParts: string[] = [];
        let layer = '0';
        let colorCode: number | undefined;
        i += 2;
        while (i < total && rawLines[i] !== '0') {
          const pCode = rawLines[i];
          const pVal = rawLines[i + 1];
          if (pCode === '8') layer = pVal;
          else if (pCode === '62') colorCode = parseInt(pVal, 10);
          else if (pCode === '1' || pCode === '3') textParts.push(pVal);
          else if (pCode === '10') x = parseFloat(pVal) || 0;
          else if (pCode === '20') y = parseFloat(pVal) || 0;
          else if (pCode === '11') { alignX = parseFloat(pVal) || 0; hasAlign = true; }
          else if (pCode === '21') { alignY = parseFloat(pVal) || 0; hasAlign = true; }
          else if (pCode === '40') height = parseFloat(pVal) || 12;
          else if (pCode === '50') rot = parseFloat(pVal) || 0;
          i += 2;
        }

        const fullRawText = textParts.join('');
        if (fullRawText) {
          const cleanText = cleanDxfText(fullRawText);
          if (cleanText) {
            // In DXF TEXT, if alignment point exists and is non-zero, it indicates actual text baseline/anchor
            const finalX = hasAlign && (alignX !== 0 || alignY !== 0) ? alignX : x;
            const finalY = hasAlign && (alignX !== 0 || alignY !== 0) ? alignY : y;
            annotations.push({
              id: `dxf_txt_${annotations.length + 1}`,
              text: cleanText,
              eastingFt: finalX,
              northingFt: finalY,
              fontSizePx: Math.max(9, Math.round(height)),
              rotationDeg: rot,
              layer: layer,
              color: getDxfColor(layer, colorCode),
            });
          }
        }
        continue;
      }
    }
    i += 2;
  }

  // Match beacon labels with nearby beacons if explicit beacons were parsed
  if (beacons.length > 0) {
    annotations.forEach((ann) => {
      let closestBeacon: Partial<CadBeacon> | null = null;
      let minDist = 35; // ft search radius
      for (const b of beacons) {
        if (b.eastingFt !== undefined && b.northingFt !== undefined) {
          const d = Math.hypot(b.eastingFt - ann.eastingFt!, b.northingFt - ann.northingFt!);
          if (d < minDist) {
            minDist = d;
            closestBeacon = b;
          }
        }
      }
      if (closestBeacon && ann.text && !ann.text.includes('\n') && ann.text.length < 25) {
        closestBeacon.name = ann.text;
      }
    });
  }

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
            lineType: getLineTypeFromLayer(layer),
            layer: layer,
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
            layer: layer,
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
            lineType: getLineTypeFromLayer(layer),
            layer: layer,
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
            lineType: getLineTypeFromLayer(layer),
            layer: layer,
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
