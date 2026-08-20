import { CadBeacon, CadLine, CadParcel } from '../types/cadSurveyTypes';
import { calculateBearingAndDistance, calculateParcelArea } from './cadastralPlan';

/**
 * Line-Line intersection in 2D plane (Easting, Northing)
 */
export function getLineIntersection(
  x1: number, y1: number, x2: number, y2: number,
  x3: number, y3: number, x4: number, y4: number,
  infiniteRay2 = false
): { x: number; y: number; onSegment1: boolean; onSegment2: boolean } | null {
  const denom = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
  if (Math.abs(denom) < 1e-9) return null; // Parallel or collinear

  const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denom;
  const ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / denom;

  const onSegment1 = ua >= -0.001 && ua <= 1.001;
  const onSegment2 = infiniteRay2 || (ub >= -0.001 && ub <= 1.001);

  return {
    x: Math.round((x1 + ua * (x2 - x1)) * 100) / 100,
    y: Math.round((y1 + ua * (y2 - y1)) * 100) / 100,
    onSegment1,
    onSegment2,
  };
}

/**
 * Move selected elements by delta Easting and delta Northing
 */
export function moveCadElements(
  beacons: CadBeacon[],
  lines: CadLine[],
  parcels: CadParcel[],
  selectedBeaconIds: string[],
  selectedLineIds: string[],
  selectedParcelIds: string[],
  deltaE: number,
  deltaN: number
): { beacons: CadBeacon[]; lines: CadLine[]; parcels: CadParcel[] } {
  // Collect all beacon IDs to move (explicitly selected or part of selected parcel)
  const beaconIdSet = new Set<string>(selectedBeaconIds);
  
  parcels.forEach((p) => {
    if (selectedParcelIds.includes(p.id)) {
      p.beaconIds.forEach((bId) => beaconIdSet.add(bId));
    }
  });

  const updatedBeacons = beacons.map((b) => {
    if (beaconIdSet.has(b.id)) {
      return {
        ...b,
        eastingFt: Math.round((b.eastingFt + deltaE) * 100) / 100,
        northingFt: Math.round((b.northingFt + deltaN) * 100) / 100,
      };
    }
    return b;
  });

  const updatedLines = lines.map((l) => {
    const isSelected = selectedLineIds.includes(l.id);
    const startMoved = l.fromBeaconId ? beaconIdSet.has(l.fromBeaconId) : isSelected;
    const endMoved = l.toBeaconId ? beaconIdSet.has(l.toBeaconId) : isSelected;

    const newStartE = startMoved ? l.startEasting + deltaE : l.startEasting;
    const newStartN = startMoved ? l.startNorthing + deltaN : l.startNorthing;
    const newEndE = endMoved ? l.endEasting + deltaE : l.endEasting;
    const newEndN = endMoved ? l.endNorthing + deltaN : l.endNorthing;

    const { distanceFt, bearingFormatted, bearingDeg } = calculateBearingAndDistance(
      newStartE,
      newStartN,
      newEndE,
      newEndN
    );

    return {
      ...l,
      startEasting: Math.round(newStartE * 100) / 100,
      startNorthing: Math.round(newStartN * 100) / 100,
      endEasting: Math.round(newEndE * 100) / 100,
      endNorthing: Math.round(newEndN * 100) / 100,
      distanceFt,
      bearingFormatted,
      bearingDeg,
    };
  });

  const updatedParcels = parcels.map((p) => {
    const parcelBeacons = p.beaconIds
      .map((id) => updatedBeacons.find((b) => b.id === id))
      .filter(Boolean) as CadBeacon[];

    if (parcelBeacons.length >= 3) {
      const area = calculateParcelArea(parcelBeacons);
      return {
        ...p,
        areaSqFt: area.sqFt,
        areaAcres: area.acres,
        areaHectares: area.hectares,
        areaPerches: area.acres * 160,
        areaSqM: area.sqMeters,
      };
    }
    return p;
  });

  return { beacons: updatedBeacons, lines: updatedLines, parcels: updatedParcels };
}

/**
 * Copy/Duplicate selected elements with an offset
 */
export function copyCadElements(
  beacons: CadBeacon[],
  lines: CadLine[],
  parcels: CadParcel[],
  selectedBeaconIds: string[],
  selectedLineIds: string[],
  selectedParcelIds: string[],
  deltaE: number,
  deltaN: number
): {
  newBeacons: CadBeacon[];
  newLines: CadLine[];
  newParcels: CadParcel[];
  beaconIdMap: Record<string, string>;
} {
  const beaconIdMap: Record<string, string> = {};
  const newBeacons: CadBeacon[] = [];
  const newLines: CadLine[] = [];
  const newParcels: CadParcel[] = [];

  const beaconIdSet = new Set<string>(selectedBeaconIds);
  parcels.forEach((p) => {
    if (selectedParcelIds.includes(p.id)) {
      p.beaconIds.forEach((bId) => beaconIdSet.add(bId));
    }
  });

  beacons.forEach((b) => {
    if (beaconIdSet.has(b.id)) {
      const newId = `b_copy_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      beaconIdMap[b.id] = newId;
      newBeacons.push({
        ...b,
        id: newId,
        name: `${b.name}_CP`,
        eastingFt: Math.round((b.eastingFt + deltaE) * 100) / 100,
        northingFt: Math.round((b.northingFt + deltaN) * 100) / 100,
      });
    }
  });

  lines.forEach((l) => {
    if (selectedLineIds.includes(l.id)) {
      const newFrom = l.fromBeaconId ? beaconIdMap[l.fromBeaconId] : undefined;
      const newTo = l.toBeaconId ? beaconIdMap[l.toBeaconId] : undefined;
      newLines.push({
        ...l,
        id: `line_copy_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        name: l.name ? `${l.name}_CP` : undefined,
        fromBeaconId: newFrom,
        toBeaconId: newTo,
        startEasting: Math.round((l.startEasting + deltaE) * 100) / 100,
        startNorthing: Math.round((l.startNorthing + deltaN) * 100) / 100,
        endEasting: Math.round((l.endEasting + deltaE) * 100) / 100,
        endNorthing: Math.round((l.endNorthing + deltaN) * 100) / 100,
      });
    }
  });

  parcels.forEach((p) => {
    if (selectedParcelIds.includes(p.id)) {
      const newBeaconIds = p.beaconIds.map((bId) => beaconIdMap[bId] || bId);
      newParcels.push({
        ...p,
        id: `parcel_copy_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        name: `${p.name} (COPY)`,
        beaconIds: newBeaconIds,
      });
    }
  });

  return { newBeacons, newLines, newParcels, beaconIdMap };
}

/**
 * Rotate Cad elements around a base point (baseE, baseN) by angle in degrees (clockwise survey convention)
 */
export function rotateCadElements(
  beacons: CadBeacon[],
  lines: CadLine[],
  parcels: CadParcel[],
  selectedBeaconIds: string[],
  selectedLineIds: string[],
  selectedParcelIds: string[],
  baseE: number,
  baseN: number,
  angleDeg: number
): { beacons: CadBeacon[]; lines: CadLine[]; parcels: CadParcel[] } {
  const rad = (angleDeg * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);

  const rotatePoint = (e: number, n: number) => {
    const dx = e - baseE;
    const dy = n - baseN;
    // In surveying coordinate system: X is Easting, Y is Northing
    // Standard rotation:
    const newE = baseE + (dx * cosA - dy * sinA);
    const newN = baseN + (dx * sinA + dy * cosA);
    return {
      easting: Math.round(newE * 100) / 100,
      northing: Math.round(newN * 100) / 100,
    };
  };

  const beaconIdSet = new Set<string>(selectedBeaconIds);
  parcels.forEach((p) => {
    if (selectedParcelIds.includes(p.id)) {
      p.beaconIds.forEach((bId) => beaconIdSet.add(bId));
    }
  });

  const updatedBeacons = beacons.map((b) => {
    if (beaconIdSet.has(b.id)) {
      const rotated = rotatePoint(b.eastingFt, b.northingFt);
      return {
        ...b,
        eastingFt: rotated.easting,
        northingFt: rotated.northing,
      };
    }
    return b;
  });

  const updatedLines = lines.map((l) => {
    const isSelected = selectedLineIds.includes(l.id);
    const startRotated = l.fromBeaconId ? beaconIdSet.has(l.fromBeaconId) : isSelected;
    const endRotated = l.toBeaconId ? beaconIdSet.has(l.toBeaconId) : isSelected;

    const pStart = startRotated ? rotatePoint(l.startEasting, l.startNorthing) : { easting: l.startEasting, northing: l.startNorthing };
    const pEnd = endRotated ? rotatePoint(l.endEasting, l.endNorthing) : { easting: l.endEasting, northing: l.endNorthing };

    const { distanceFt, bearingFormatted, bearingDeg } = calculateBearingAndDistance(
      pStart.easting,
      pStart.northing,
      pEnd.easting,
      pEnd.northing
    );

    return {
      ...l,
      startEasting: pStart.easting,
      startNorthing: pStart.northing,
      endEasting: pEnd.easting,
      endNorthing: pEnd.northing,
      distanceFt,
      bearingFormatted,
      bearingDeg,
    };
  });

  const updatedParcels = parcels.map((p) => {
    const parcelBeacons = p.beaconIds
      .map((id) => updatedBeacons.find((b) => b.id === id))
      .filter(Boolean) as CadBeacon[];

    if (parcelBeacons.length >= 3) {
      const area = calculateParcelArea(parcelBeacons);
      return {
        ...p,
        areaSqFt: area.sqFt,
        areaAcres: area.acres,
        areaHectares: area.hectares,
        areaPerches: area.acres * 160,
        areaSqM: area.sqMeters,
      };
    }
    return p;
  });

  return { beacons: updatedBeacons, lines: updatedLines, parcels: updatedParcels };
}

/**
 * Offset a single line parallel by distanceFt to left or right side
 */
export function offsetCadLine(
  line: CadLine,
  distanceFt: number,
  side: 'left' | 'right' = 'left'
): CadLine {
  const dx = line.endEasting - line.startEasting;
  const dy = line.endNorthing - line.startNorthing;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < 1e-6) return line;

  // Normal vector
  // Left normal: (-dy, dx), Right normal: (dy, -dx)
  const sign = side === 'left' ? 1 : -1;
  const nx = (-dy / len) * distanceFt * sign;
  const ny = (dx / len) * distanceFt * sign;

  const startE = Math.round((line.startEasting + nx) * 100) / 100;
  const startN = Math.round((line.startNorthing + ny) * 100) / 100;
  const endE = Math.round((line.endEasting + nx) * 100) / 100;
  const endN = Math.round((line.endNorthing + ny) * 100) / 100;

  const { distanceFt: dFt, bearingFormatted, bearingDeg } = calculateBearingAndDistance(startE, startN, endE, endN);

  return {
    id: `line_offset_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    name: line.name ? `${line.name}_OFFSET` : undefined,
    startEasting: startE,
    startNorthing: startN,
    endEasting: endE,
    endNorthing: endN,
    distanceFt: dFt,
    bearingDeg,
    bearingFormatted,
    lineType: 'offset_setback',
    strokeWidth: 1.5,
    dashed: true,
    color: '#38bdf8',
  };
}

/**
 * Split a line at a given coordinate point (splitE, splitN)
 */
export function splitCadLineAtPoint(
  line: CadLine,
  splitE: number,
  splitN: number,
  newBeaconName?: string
): {
  newBeacon: CadBeacon;
  line1: CadLine;
  line2: CadLine;
} {
  const beaconId = `b_split_${Date.now()}`;
  const newBeacon: CadBeacon = {
    id: beaconId,
    name: newBeaconName || `SP_${Math.floor(Math.random() * 1000)}`,
    eastingFt: Math.round(splitE * 100) / 100,
    northingFt: Math.round(splitN * 100) / 100,
    beaconType: 'iron_pin',
  };

  const { distanceFt: d1, bearingFormatted: bf1, bearingDeg: bd1 } = calculateBearingAndDistance(
    line.startEasting,
    line.startNorthing,
    newBeacon.eastingFt,
    newBeacon.northingFt
  );

  const { distanceFt: d2, bearingFormatted: bf2, bearingDeg: bd2 } = calculateBearingAndDistance(
    newBeacon.eastingFt,
    newBeacon.northingFt,
    line.endEasting,
    line.endNorthing
  );

  const line1: CadLine = {
    ...line,
    id: `line_${Date.now()}_1`,
    endEasting: newBeacon.eastingFt,
    endNorthing: newBeacon.northingFt,
    toBeaconId: newBeacon.id,
    distanceFt: d1,
    bearingDeg: bd1,
    bearingFormatted: bf1,
  };

  const line2: CadLine = {
    ...line,
    id: `line_${Date.now()}_2`,
    startEasting: newBeacon.eastingFt,
    startNorthing: newBeacon.northingFt,
    fromBeaconId: newBeacon.id,
    distanceFt: d2,
    bearingDeg: bd2,
    bearingFormatted: bf2,
  };

  return { newBeacon, line1, line2 };
}

/**
 * Join two connected lines that share a common point
 */
export function joinConnectedLines(
  line1: CadLine,
  line2: CadLine
): CadLine | null {
  // Check common points
  const matchTolerance = 0.5; // feet
  const dStartStart = Math.hypot(line1.startEasting - line2.startEasting, line1.startNorthing - line2.startNorthing);
  const dEndStart = Math.hypot(line1.endEasting - line2.startEasting, line1.endNorthing - line2.startNorthing);
  const dEndEnd = Math.hypot(line1.endEasting - line2.endEasting, line1.endNorthing - line2.endNorthing);
  const dStartEnd = Math.hypot(line1.startEasting - line2.endEasting, line1.startNorthing - line2.endNorthing);

  let newStartE = line1.startEasting;
  let newStartN = line1.startNorthing;
  let newEndE = line2.endEasting;
  let newEndN = line2.endNorthing;
  let fromB = line1.fromBeaconId;
  let toB = line2.toBeaconId;

  if (dEndStart < matchTolerance) {
    // line1 (start -> end) -> line2 (start -> end)
    newStartE = line1.startEasting;
    newStartN = line1.startNorthing;
    newEndE = line2.endEasting;
    newEndN = line2.endNorthing;
    fromB = line1.fromBeaconId;
    toB = line2.toBeaconId;
  } else if (dStartEnd < matchTolerance) {
    // line2 (start -> end) -> line1 (start -> end)
    newStartE = line2.startEasting;
    newStartN = line2.startNorthing;
    newEndE = line1.endEasting;
    newEndN = line1.endNorthing;
    fromB = line2.fromBeaconId;
    toB = line1.toBeaconId;
  } else if (dEndEnd < matchTolerance) {
    newStartE = line1.startEasting;
    newStartN = line1.startNorthing;
    newEndE = line2.startEasting;
    newEndN = line2.startNorthing;
    fromB = line1.fromBeaconId;
    toB = line2.fromBeaconId;
  } else if (dStartStart < matchTolerance) {
    newStartE = line1.endEasting;
    newStartN = line1.endNorthing;
    newEndE = line2.endEasting;
    newEndN = line2.endNorthing;
    fromB = line1.toBeaconId;
    toB = line2.toBeaconId;
  } else {
    return null; // Not connected
  }

  const { distanceFt, bearingFormatted, bearingDeg } = calculateBearingAndDistance(
    newStartE,
    newStartN,
    newEndE,
    newEndN
  );

  return {
    id: `line_joined_${Date.now()}`,
    name: line1.name ? `${line1.name}_JOIN` : undefined,
    fromBeaconId: fromB,
    toBeaconId: toB,
    startEasting: newStartE,
    startNorthing: newStartN,
    endEasting: newEndE,
    endNorthing: newEndN,
    lineType: line1.lineType,
    distanceFt,
    bearingDeg,
    bearingFormatted,
    color: line1.color,
    strokeWidth: line1.strokeWidth,
  };
}

/**
 * Trim a subject line at intersection with a boundary line
 * clickE, clickN determines which side of the trimmed line gets removed
 */
export function trimLineWithBoundary(
  subject: CadLine,
  boundary: CadLine,
  clickE: number,
  clickN: number
): CadLine | null {
  const isect = getLineIntersection(
    subject.startEasting, subject.startNorthing,
    subject.endEasting, subject.endNorthing,
    boundary.startEasting, boundary.startNorthing,
    boundary.endEasting, boundary.endNorthing,
    false
  );

  if (!isect) return null;

  // Measure distance from click to start vs click to end
  const distToStart = Math.hypot(clickE - subject.startEasting, clickN - subject.startNorthing);
  const distToEnd = Math.hypot(clickE - subject.endEasting, clickN - subject.endNorthing);

  let newStartE = subject.startEasting;
  let newStartN = subject.startNorthing;
  let newEndE = subject.endEasting;
  let newEndN = subject.endNorthing;
  let fromB = subject.fromBeaconId;
  let toB = subject.toBeaconId;

  if (distToStart < distToEnd) {
    // Trim away start side
    newStartE = isect.x;
    newStartN = isect.y;
    fromB = undefined;
  } else {
    // Trim away end side
    newEndE = isect.x;
    newEndN = isect.y;
    toB = undefined;
  }

  const { distanceFt, bearingFormatted, bearingDeg } = calculateBearingAndDistance(
    newStartE,
    newStartN,
    newEndE,
    newEndN
  );

  return {
    ...subject,
    id: `line_trimmed_${Date.now()}`,
    startEasting: newStartE,
    startNorthing: newStartN,
    endEasting: newEndE,
    endNorthing: newEndN,
    fromBeaconId: fromB,
    toBeaconId: toB,
    distanceFt,
    bearingDeg,
    bearingFormatted,
  };
}

/**
 * Extend a subject line to meet an intersection with boundary line
 */
export function extendLineToBoundary(
  subject: CadLine,
  boundary: CadLine
): CadLine | null {
  // Ray from start through end
  const isect = getLineIntersection(
    subject.startEasting, subject.startNorthing,
    subject.endEasting, subject.endNorthing,
    boundary.startEasting, boundary.startNorthing,
    boundary.endEasting, boundary.endNorthing,
    true
  );

  if (!isect) return null;

  // Extend end point to intersection point
  const { distanceFt, bearingFormatted, bearingDeg } = calculateBearingAndDistance(
    subject.startEasting,
    subject.startNorthing,
    isect.x,
    isect.y
  );

  return {
    ...subject,
    id: `line_extended_${Date.now()}`,
    endEasting: isect.x,
    endNorthing: isect.y,
    toBeaconId: undefined,
    distanceFt,
    bearingDeg,
    bearingFormatted,
  };
}
