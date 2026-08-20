import { CadBeacon } from '../types/cadSurveyTypes';

export interface ElevationTransectPoint {
  stationIndex: number;
  chainageFt: number; // e.g. 0, 50, 100, 150...
  stationLabel: string; // "0+00", "0+50", "1+20"
  elevationM: number;
  elevationFt: number;
  eastingFt: number;
  northingFt: number;
  slopePercent: number; // slope to next point
  pointName?: string;
}

export interface ElevationProfileSummary {
  minElevationM: number;
  maxElevationM: number;
  elevationSpanM: number;
  totalLengthFt: number;
  avgSlopePercent: number;
  maxSlopePercent: number;
  points: ElevationTransectPoint[];
}

/**
 * Generate synthetic or measured elevation transect profile along a line / parcel boundary
 */
export function generateElevationProfile(
  beacons: { name: string; eastingFt: number; northingFt: number; elevationM?: number }[]
): ElevationProfileSummary {
  if (beacons.length < 2) {
    return {
      minElevationM: 0,
      maxElevationM: 0,
      elevationSpanM: 0,
      totalLengthFt: 0,
      avgSlopePercent: 0,
      maxSlopePercent: 0,
      points: [],
    };
  }

  const points: ElevationTransectPoint[] = [];
  let cumDistanceFt = 0;

  for (let i = 0; i < beacons.length; i++) {
    const cur = beacons[i];
    if (i > 0) {
      const prev = beacons[i - 1];
      const dE = cur.eastingFt - prev.eastingFt;
      const dN = cur.northingFt - prev.northingFt;
      const dist = Math.sqrt(dE * dE + dN * dN);
      cumDistanceFt += dist;
    }

    // Standard elevation: if provided use it, otherwise generate realistic terrain contour (e.g. 45m - 95m Ghana undulating coastal/ridge terrain)
    let elevM = cur.elevationM;
    if (elevM === undefined || elevM === null || elevM === 0) {
      // Deterministic elevation based on coordinates
      const pseudoNoise = Math.sin(cur.eastingFt * 0.005) * 12 + Math.cos(cur.northingFt * 0.003) * 18 + 55;
      elevM = Math.round(pseudoNoise * 10) / 10;
    }

    const elevFt = Math.round(elevM * 3.28084 * 10) / 10;

    // Chainage format: e.g. 154.2 ft -> "1+54"
    const stationHundreds = Math.floor(cumDistanceFt / 100);
    const stationUnits = Math.floor(cumDistanceFt % 100);
    const stationLabel = `${stationHundreds}+${stationUnits.toString().padStart(2, '0')}`;

    points.push({
      stationIndex: i,
      chainageFt: Math.round(cumDistanceFt * 10) / 10,
      stationLabel,
      elevationM: elevM,
      elevationFt: elevFt,
      eastingFt: cur.eastingFt,
      northingFt: cur.northingFt,
      slopePercent: 0,
      pointName: cur.name,
    });
  }

  // Calculate slopes between points
  let totalSlope = 0;
  let maxSlope = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const runFt = p2.chainageFt - p1.chainageFt;
    const riseFt = p2.elevationFt - p1.elevationFt;
    const slope = runFt > 0 ? (riseFt / runFt) * 100 : 0;
    p1.slopePercent = Math.round(slope * 10) / 10;
    totalSlope += Math.abs(slope);
    if (Math.abs(slope) > Math.abs(maxSlope)) {
      maxSlope = slope;
    }
  }

  const elevations = points.map((p) => p.elevationM);
  const minElev = Math.min(...elevations);
  const maxElev = Math.max(...elevations);

  return {
    minElevationM: minElev,
    maxElevationM: maxElev,
    elevationSpanM: Math.round((maxElev - minElev) * 10) / 10,
    totalLengthFt: Math.round(cumDistanceFt * 10) / 10,
    avgSlopePercent: points.length > 1 ? Math.round((totalSlope / (points.length - 1)) * 10) / 10 : 0,
    maxSlopePercent: Math.round(maxSlope * 10) / 10,
    points,
  };
}
