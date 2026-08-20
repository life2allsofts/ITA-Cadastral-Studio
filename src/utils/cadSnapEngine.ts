import { CadBeacon, CadLine } from '../types/cadSurveyTypes';
import { getLineIntersection } from './cadEditingTools';

export type SnapType = 'endpoint' | 'midpoint' | 'intersection' | 'grid' | 'polar_angle' | 'perpendicular' | 'none';

export interface SnapTarget {
  type: SnapType;
  eastingFt: number;
  northingFt: number;
  label: string;
  distancePx: number;
  sourceId?: string;
  polarAngleDeg?: number;
  guideLine?: { startE: number; startN: number; endE: number; endN: number };
}

export interface SnapSettings {
  grid: boolean;
  gridIntervalFt: number;
  endpoint: boolean;
  midpoint: boolean;
  intersection: boolean;
  perpendicular: boolean;
  polarAngle: boolean;
  polarAngleStepDeg: number; // 15, 30, 45, 90
  snapRadiusPx: number;
}

export const DEFAULT_SNAP_SETTINGS: SnapSettings = {
  grid: true,
  gridIntervalFt: 1000,
  endpoint: true,
  midpoint: true,
  intersection: true,
  perpendicular: true,
  polarAngle: true,
  polarAngleStepDeg: 45,
  snapRadiusPx: 18,
};

/**
 * Finds the best snapping candidate given the raw cursor position in world coords (feet),
 * current zoom level, beacons, lines, and optional active anchor point (for polar/perpendicular).
 */
export function findSnapCandidate(
  cursorE: number,
  cursorN: number,
  beacons: CadBeacon[],
  lines: CadLine[],
  zoom: number,
  settings: SnapSettings = DEFAULT_SNAP_SETTINGS,
  anchorPoint?: { eastingFt: number; northingFt: number }
): SnapTarget | null {
  const radiusFt = settings.snapRadiusPx / (zoom || 1);
  let bestCandidate: SnapTarget | null = null;
  let minDistanceFt = radiusFt;

  // 1. ENDPOINT SNAPS: Beacons & Line Ends
  if (settings.endpoint) {
    for (const b of beacons) {
      const d = Math.hypot(b.eastingFt - cursorE, b.northingFt - cursorN);
      if (d < minDistanceFt) {
        minDistanceFt = d;
        bestCandidate = {
          type: 'endpoint',
          eastingFt: b.eastingFt,
          northingFt: b.northingFt,
          label: `Endpoint: ${b.name}`,
          distancePx: d * zoom,
          sourceId: b.id,
        };
      }
    }

    for (const l of lines) {
      const dStart = Math.hypot(l.startEasting - cursorE, l.startNorthing - cursorN);
      if (dStart < minDistanceFt) {
        minDistanceFt = dStart;
        bestCandidate = {
          type: 'endpoint',
          eastingFt: l.startEasting,
          northingFt: l.startNorthing,
          label: 'Endpoint',
          distancePx: dStart * zoom,
          sourceId: l.id,
        };
      }
      const dEnd = Math.hypot(l.endEasting - cursorE, l.endNorthing - cursorN);
      if (dEnd < minDistanceFt) {
        minDistanceFt = dEnd;
        bestCandidate = {
          type: 'endpoint',
          eastingFt: l.endEasting,
          northingFt: l.endNorthing,
          label: 'Endpoint',
          distancePx: dEnd * zoom,
          sourceId: l.id,
        };
      }
    }
  }

  // 2. MIDPOINT SNAPS: Middle of line segments
  if (settings.midpoint) {
    for (const l of lines) {
      const midE = (l.startEasting + l.endEasting) / 2;
      const midN = (l.startNorthing + l.endNorthing) / 2;
      const d = Math.hypot(midE - cursorE, midN - cursorN);
      if (d < minDistanceFt) {
        minDistanceFt = d;
        bestCandidate = {
          type: 'midpoint',
          eastingFt: Math.round(midE * 100) / 100,
          northingFt: Math.round(midN * 100) / 100,
          label: 'Midpoint',
          distancePx: d * zoom,
          sourceId: l.id,
        };
      }
    }
  }

  // 3. INTERSECTION SNAPS: Crossing lines
  if (settings.intersection && lines.length >= 2) {
    for (let i = 0; i < lines.length; i++) {
      for (let j = i + 1; j < lines.length; j++) {
        const l1 = lines[i];
        const l2 = lines[j];
        const isect = getLineIntersection(
          l1.startEasting, l1.startNorthing,
          l1.endEasting, l1.endNorthing,
          l2.startEasting, l2.startNorthing,
          l2.endEasting, l2.endNorthing
        );
        if (isect && isect.onSegment1 && isect.onSegment2) {
          const d = Math.hypot(isect.x - cursorE, isect.y - cursorN);
          if (d < minDistanceFt) {
            minDistanceFt = d;
            bestCandidate = {
              type: 'intersection',
              eastingFt: isect.x,
              northingFt: isect.y,
              label: 'Intersection',
              distancePx: d * zoom,
            };
          }
        }
      }
    }
  }

  // 4. POLAR ANGLE TRACKING (Ortho & Polar Snap from Anchor)
  if (settings.polarAngle && anchorPoint) {
    const dx = cursorE - anchorPoint.eastingFt;
    const dy = cursorN - anchorPoint.northingFt;
    const dist = Math.hypot(dx, dy);
    if (dist > 5) {
      // Calculate angle in degrees from East (0 to 360)
      let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (angleDeg < 0) angleDeg += 360;

      const step = settings.polarAngleStepDeg || 45;
      const snapAngle = Math.round(angleDeg / step) * step;
      const angleDiff = Math.abs(angleDeg - snapAngle);

      // Snap if within 3 degrees
      if (angleDiff < 3.5 || angleDiff > 356.5) {
        const rad = (snapAngle * Math.PI) / 180;
        const snappedE = anchorPoint.eastingFt + dist * Math.cos(rad);
        const snappedN = anchorPoint.northingFt + dist * Math.sin(rad);
        const d = Math.hypot(snappedE - cursorE, snappedN - cursorN);

        if (d < minDistanceFt) {
          minDistanceFt = d;
          bestCandidate = {
            type: 'polar_angle',
            eastingFt: Math.round(snappedE * 100) / 100,
            northingFt: Math.round(snappedN * 100) / 100,
            label: `Polar: ${snapAngle % 360}°`,
            polarAngleDeg: snapAngle % 360,
            distancePx: d * zoom,
            guideLine: {
              startE: anchorPoint.eastingFt,
              startN: anchorPoint.northingFt,
              endE: snappedE,
              endN: snappedN,
            },
          };
        }
      }
    }
  }

  // 5. GRID SNAP: Ghana Grid intervals (e.g. 500 or 1000 ft)
  if (settings.grid && !bestCandidate) {
    const interval = settings.gridIntervalFt || 1000;
    const gridE = Math.round(cursorE / interval) * interval;
    const gridN = Math.round(cursorN / interval) * interval;
    const d = Math.hypot(gridE - cursorE, gridN - cursorN);
    if (d < radiusFt * 1.5) {
      bestCandidate = {
        type: 'grid',
        eastingFt: gridE,
        northingFt: gridN,
        label: `Grid (${interval} ft)`,
        distancePx: d * zoom,
      };
    }
  }

  return bestCandidate;
}
