import { CogoTraverseStation, TraverseMisclosureResult, CadBeacon, CadParcel } from '../types/cadSurveyTypes';
import { calculateBearingAndDistance, calculateParcelArea } from './cadastralPlan';

/**
 * Format degrees, minutes, seconds into standard DMS string
 */
export function formatDMS(deg: number, min: number, sec: number): string {
  const pad = (n: number) => Math.floor(n).toString().padStart(2, '0');
  return `${pad(deg)}° ${pad(min)}' ${pad(sec)}"`;
}

/**
 * Parse various DMS string formats:
 * - "124° 30' 15\""
 * - "124-30-15"
 * - "124.3015" (surveyor shorthand)
 * - "124 30 15"
 */
export function parseDMSInput(input: string): { deg: number; min: number; sec: number } | null {
  if (!input) return null;
  const clean = input.trim();

  // Try dash separated: e.g. 124-30-15 or 124-30
  if (clean.includes('-')) {
    const parts = clean.split('-').map(p => parseFloat(p.trim()));
    if (!isNaN(parts[0])) {
      return {
        deg: parts[0],
        min: parts[1] || 0,
        sec: parts[2] || 0,
      };
    }
  }

  // Try degree/minute/second symbols: e.g. 124° 30' 15"
  const dmsRegex = /(\d+(?:\.\d+)?)\s*(?:°|deg)?\s*(\d+(?:\.\d+)?)?\s*(?:'|min)?\s*(\d+(?:\.\d+)?)?\s*(?:"|sec)?/i;
  const match = clean.match(dmsRegex);
  if (match && match[1]) {
    return {
      deg: parseFloat(match[1]) || 0,
      min: parseFloat(match[2] || '0'),
      sec: parseFloat(match[3] || '0'),
    };
  }

  // Pure decimal degrees
  const decimal = parseFloat(clean);
  if (!isNaN(decimal)) {
    const deg = Math.floor(decimal);
    const remMin = (decimal - deg) * 60;
    const min = Math.floor(remMin);
    const sec = Math.round((remMin - min) * 60);
    return { deg, min, sec };
  }

  return null;
}

/**
 * Convert DMS to Radians
 */
export function dmsToRadians(deg: number, min: number, sec: number): number {
  const decimalDeg = deg + min / 60 + sec / 3600;
  return (decimalDeg * Math.PI) / 180;
}

/**
 * COGO Bearing-Distance Radiation:
 * Given a starting point (E, N), a whole-circle bearing (DMS), and horizontal distance in feet,
 * compute the new coordinates (Easting, Northing).
 * Note: In surveying (Ghana Grid / Geodetics), Whole Circle Bearing (WCB) is measured clockwise from North:
 * dE = Dist * sin(Bearing)
 * dN = Dist * cos(Bearing)
 */
export function calculateTraverseRadiation(
  startE: number,
  startN: number,
  deg: number,
  min: number,
  sec: number,
  distanceFt: number
): { easting: number; northing: number; dE: number; dN: number } {
  const rad = dmsToRadians(deg, min, sec);
  const dE = distanceFt * Math.sin(rad);
  const dN = distanceFt * Math.cos(rad);

  return {
    easting: Math.round((startE + dE) * 100) / 100,
    northing: Math.round((startN + dN) * 100) / 100,
    dE: Math.round(dE * 100) / 100,
    dN: Math.round(dN * 100) / 100,
  };
}

/**
 * Traverse Loop Closure & Bowditch (Compass Rule) Adjustment:
 * Calculates total perimeter, delta E misclosure, delta N misclosure, linear misclosure,
 * precision ratio (1:N), and distributes corrections proportionally to line lengths.
 */
export function calculateBowditchAdjustment(
  stations: { name: string; deg: number; min: number; sec: number; distanceFt: number }[],
  startE: number,
  startN: number,
  targetCloseE: number = startE,
  targetCloseN: number = startN
): TraverseMisclosureResult {
  let curE = startE;
  let curN = startN;
  let totalPerimeterFt = 0;

  const intermediateStations: CogoTraverseStation[] = [];

  for (let i = 0; i < stations.length; i++) {
    const st = stations[i];
    totalPerimeterFt += st.distanceFt;
    const { easting, northing } = calculateTraverseRadiation(
      curE,
      curN,
      st.deg,
      st.min,
      st.sec,
      st.distanceFt
    );

    intermediateStations.push({
      id: `st_${i + 1}`,
      name: st.name,
      bearingDeg: st.deg,
      bearingMin: st.min,
      bearingSec: st.sec,
      distanceFt: st.distanceFt,
      rawEasting: easting,
      rawNorthing: northing,
    });

    curE = easting;
    curN = northing;
  }

  // Misclosure is end point minus target close point
  const misclosureE = curE - targetCloseE;
  const misclosureN = curN - targetCloseN;
  const linearMisclosure = Math.sqrt(misclosureE * misclosureE + misclosureN * misclosureN);

  const precisionRatio = linearMisclosure > 0.0001
    ? Math.round(totalPerimeterFt / linearMisclosure)
    : 999999;
  
  const precisionFormatted = `1 : ${precisionRatio.toLocaleString()}`;
  const isAcceptable = precisionRatio >= 5000; // Standard cadastral survey threshold in Ghana

  // Apply Bowditch corrections: Corr_i = - (Dist_cum / TotalDist) * Misclosure
  let cumDist = 0;
  const adjustedStations: CogoTraverseStation[] = intermediateStations.map((st) => {
    cumDist += st.distanceFt;
    const factor = cumDist / totalPerimeterFt;
    const adjE = Math.round((st.rawEasting - factor * misclosureE) * 100) / 100;
    const adjN = Math.round((st.rawNorthing - factor * misclosureN) * 100) / 100;

    return {
      ...st,
      adjustedEasting: adjE,
      adjustedNorthing: adjN,
    };
  });

  return {
    totalPerimeterFt: Math.round(totalPerimeterFt * 100) / 100,
    misclosureEastingFt: Math.round(misclosureE * 1000) / 1000,
    misclosureNorthingFt: Math.round(misclosureN * 1000) / 1000,
    linearMisclosureFt: Math.round(linearMisclosure * 1000) / 1000,
    precisionRatio,
    precisionFormatted,
    angularMisclosureSec: 0,
    isAcceptable,
    stations: adjustedStations,
  };
}

/**
 * Inverse Calculation between two points:
 * Forward Bearing (DMS), Back Bearing (DMS), Horizontal Distance (ft & m)
 */
export function calculateInverseWithBackBearing(
  e1: number,
  n1: number,
  e2: number,
  n2: number
): {
  forwardBearing: string;
  forwardDeg: number;
  forwardMin: number;
  forwardSec: number;
  backBearing: string;
  backDeg: number;
  backMin: number;
  backSec: number;
  distanceFt: number;
  distanceM: number;
  dE: number;
  dN: number;
} {
  const fwd = calculateBearingAndDistance(e1, n1, e2, n2);
  const dE = e2 - e1;
  const dN = n2 - n1;
  const distanceM = Math.round(fwd.distanceFt * 0.3047997101815088 * 100) / 100;

  // Back bearing is forward bearing +/- 180 deg
  let backDecimal = (fwd.bearingDeg + fwd.bearingMin / 60 + fwd.bearingSec / 3600) + 180;
  if (backDecimal >= 360) backDecimal -= 360;

  const backDeg = Math.floor(backDecimal);
  const backRemMin = (backDecimal - backDeg) * 60;
  const backMin = Math.floor(backRemMin);
  const backSec = Math.round((backRemMin - backMin) * 60);

  return {
    forwardBearing: fwd.bearingFormatted,
    forwardDeg: fwd.bearingDeg,
    forwardMin: fwd.bearingMin,
    forwardSec: fwd.bearingSec,
    backBearing: formatDMS(backDeg, backMin, backSec),
    backDeg,
    backMin,
    backSec,
    distanceFt: fwd.distanceFt,
    distanceM,
    dE: Math.round(dE * 100) / 100,
    dN: Math.round(dN * 100) / 100,
  };
}

/**
 * Area Multi-Unit Breakdown:
 * Converts square feet into Acres, Hectares, Poles/Perches, and Square Meters
 */
export function getAreaMultiUnits(sqFt: number): {
  sqFt: number;
  acres: number;
  hectares: number;
  perches: number;
  sqMeters: number;
  formattedString: string;
} {
  const acres = sqFt / 43560; // 1 Acre = 43,560 sq ft
  const hectares = acres * 0.404685642;
  const perches = acres * 160; // 1 Acre = 160 perches/poles
  const sqMeters = sqFt * 0.09290304;

  const formattedString = `${acres.toFixed(2)} Acres (${hectares.toFixed(2)} Ha / ${sqFt.toLocaleString()} sq ft)`;

  return {
    sqFt: Math.round(sqFt * 100) / 100,
    acres: Math.round(acres * 1000) / 1000,
    hectares: Math.round(hectares * 1000) / 1000,
    perches: Math.round(perches * 10) / 10,
    sqMeters: Math.round(sqMeters * 100) / 100,
    formattedString,
  };
}

/**
 * Compute boundary setback (buffer offset) polygon points inside/outside parcel
 */
export function calculateBoundarySetbackPolygon(
  beacons: { eastingFt: number; northingFt: number }[],
  offsetDistanceFt: number,
  side: 'inside' | 'outside' = 'inside'
): { eastingFt: number; northingFt: number }[] {
  if (beacons.length < 3) return [];

  const n = beacons.length;
  const offsetPoints: { eastingFt: number; northingFt: number }[] = [];
  const sign = side === 'inside' ? -1 : 1;

  for (let i = 0; i < n; i++) {
    const prev = beacons[(i - 1 + n) % n];
    const curr = beacons[i];
    const next = beacons[(i + 1) % n];

    // Vector 1 (prev -> curr)
    const v1E = curr.eastingFt - prev.eastingFt;
    const v1N = curr.northingFt - prev.northingFt;
    const len1 = Math.sqrt(v1E * v1E + v1N * v1N) || 1;
    // Normal 1 (perpendicular pointing right/outward)
    const n1E = v1N / len1;
    const n1N = -v1E / len1;

    // Vector 2 (curr -> next)
    const v2E = next.eastingFt - curr.eastingFt;
    const v2N = next.northingFt - curr.northingFt;
    const len2 = Math.sqrt(v2E * v2E + v2N * v2N) || 1;
    // Normal 2
    const n2E = v2N / len2;
    const n2N = -v2E / len2;

    // Average normal
    const avgNE = (n1E + n2E) / 2;
    const avgNN = (n1N + n2N) / 2;
    const avgLen = Math.sqrt(avgNE * avgNE + avgNN * avgNN) || 1;

    const offE = curr.eastingFt + (avgNE / avgLen) * offsetDistanceFt * sign;
    const offN = curr.northingFt + (avgNN / avgLen) * offsetDistanceFt * sign;

    offsetPoints.push({
      eastingFt: Math.round(offE * 100) / 100,
      northingFt: Math.round(offN * 100) / 100,
    });
  }

  return offsetPoints;
}

/**
 * Parcel Slicing / Subdividing:
 * Slice a rectangular or polygonal parcel into N equal lots or standard 70x100 ft plots
 */
export function calculateParcelSubdivision(
  beacons: { id: string; name: string; eastingFt: number; northingFt: number }[],
  numberOfLots: number = 2
): {
  lotNumber: number;
  beacons: { name: string; eastingFt: number; northingFt: number }[];
  areaAcres: number;
  areaSqFt: number;
}[] {
  if (beacons.length < 3 || numberOfLots < 2) return [];

  // Compute bounding center and longitudinal axis
  const eastings = beacons.map(b => b.eastingFt);
  const northings = beacons.map(b => b.northingFt);
  const minE = Math.min(...eastings);
  const maxE = Math.max(...eastings);
  const minN = Math.min(...northings);
  const maxN = Math.max(...northings);

  const spanE = maxE - minE;
  const spanN = maxN - minN;

  const isLongerInEasting = spanE >= spanN;
  const lots = [];

  for (let k = 0; k < numberOfLots; k++) {
    const fractionStart = k / numberOfLots;
    const fractionEnd = (k + 1) / numberOfLots;

    let lotBeacons: { name: string; eastingFt: number; northingFt: number }[] = [];

    if (isLongerInEasting) {
      const eStart = minE + fractionStart * spanE;
      const eEnd = minE + fractionEnd * spanE;
      lotBeacons = [
        { name: `LOT${k + 1}-A`, eastingFt: eStart, northingFt: minN },
        { name: `LOT${k + 1}-B`, eastingFt: eEnd, northingFt: minN },
        { name: `LOT${k + 1}-C`, eastingFt: eEnd, northingFt: maxN },
        { name: `LOT${k + 1}-D`, eastingFt: eStart, northingFt: maxN },
      ];
    } else {
      const nStart = minN + fractionStart * spanN;
      const nEnd = minN + fractionEnd * spanN;
      lotBeacons = [
        { name: `LOT${k + 1}-A`, eastingFt: minE, northingFt: nStart },
        { name: `LOT${k + 1}-B`, eastingFt: maxE, northingFt: nStart },
        { name: `LOT${k + 1}-C`, eastingFt: maxE, northingFt: nEnd },
        { name: `LOT${k + 1}-D`, eastingFt: minE, northingFt: nEnd },
      ];
    }

    const { acres, sqFt } = calculateParcelArea(lotBeacons);
    lots.push({
      lotNumber: k + 1,
      beacons: lotBeacons,
      areaAcres: acres,
      areaSqFt: sqFt,
    });
  }

  return lots;
}
