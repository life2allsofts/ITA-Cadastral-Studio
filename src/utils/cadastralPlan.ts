import React from 'react';
import { wgs84ToGhanaGrid } from './ghanaGrid';
import { GhanaGridConversionResult } from '../types';

export interface BeaconEntry {
  id: string;
  name: string; // e.g. "SGGA.C3335/26/1"
  lat: number;
  lon: number;
  eastingFt: number;
  northingFt: number;
  offsetX?: number; // Movable label horizontal offset in SVG px
  offsetY?: number; // Movable label vertical offset in SVG px
}

export interface GhanaRegionInfo {
  name: string;
  code: string; // e.g. "GAR"
  capital: string;
}

export const GHANA_REGIONS: GhanaRegionInfo[] = [
  { name: 'GREATER ACCRA', code: 'GAR', capital: 'Accra' },
  { name: 'ASHANTI', code: 'AR', capital: 'Kumasi' },
  { name: 'CENTRAL', code: 'CR', capital: 'Cape Coast' },
  { name: 'EASTERN', code: 'ER', capital: 'Koforidua' },
  { name: 'WESTERN', code: 'WR', capital: 'Sekondi-Takoradi' },
  { name: 'WESTERN NORTH', code: 'WNR', capital: 'Sefwi Wiawso' },
  { name: 'VOLTA', code: 'VR', capital: 'Ho' },
  { name: 'OTI', code: 'OR', capital: 'Dambai' },
  { name: 'NORTHERN', code: 'NR', capital: 'Tamale' },
  { name: 'NORTH EAST', code: 'NER', capital: 'Nalerigu' },
  { name: 'SAVANNAH', code: 'SR', capital: 'Damongo' },
  { name: 'UPPER EAST', code: 'UER', capital: 'Bolgatanga' },
  { name: 'UPPER WEST', code: 'UWR', capital: 'Wa' },
  { name: 'BONO', code: 'BR', capital: 'Sunyani' },
  { name: 'BONO EAST', code: 'BER', capital: 'Techiman' },
  { name: 'AHAFO', code: 'AHR', capital: 'Goaso' },
];

export interface CadastralTableColumn {
  id: string;
  label: string;
  align?: 'left' | 'center' | 'right';
  isCustom?: boolean;
}

export interface CadastralBoundaryScheduleRow {
  id?: string;
  beaconFrom: string;
  northingX: number;
  eastingY: number;
  bearingDeg: number;
  bearingMin: number;
  bearingSec: number;
  distanceFt: number;
  beaconTo: string;
  customValues?: Record<string, string>;
}

export interface TieLineEntry {
  id?: string;
  beaconFrom: string; // e.g. "SGGA.EX.TD.19/2"
  northingX: number;
  eastingY: number;
  bearingDeg: number;
  bearingMin: number;
  distanceFt: number;
  beaconTo: string; // e.g. "SGGA.C3335/26/1"
  customValues?: Record<string, string>;
}

export interface CustomTableRow {
  id: string;
  beaconFrom: string;
  northingX?: string | number;
  eastingY?: string | number;
  bearingDeg?: string | number;
  bearingMin?: string | number;
  distanceFt?: string | number;
  beaconTo: string;
  customValues?: Record<string, string>;
  isCustomRow?: boolean;
}

export type CadastralPaperSize = 'A4' | 'A3' | 'A2' | 'A1' | 'A0';

export interface CadastralPlanConfig {
  title: string; // "PLAN OF LAND"
  clientNames: string; // "WILLIAM APPIAGYEI AND HANNAH ASIEDUAA BOATENG"
  legendDescription: string; // "Shewn Edged Pink"
  scaleText: string; // "Scale 1 : 2500"
  scaleRatio: number; // 2500
  paperSize: CadastralPaperSize;
  orientation: 'portrait' | 'landscape';
  locality: string; // "NEW NINGO"
  district: string; // "Ni.P.D.A."
  region: string; // "GREATER ACCRA"
  regionalSurveyorCode: string; // "GAR" (e.g. GAR, AR, WR, CR, ER, etc.)
  surveyorName: string; // "DANIEL ODOTEI BROWN"
  surveyorType: string; // "Licensed Surveyor"
  surveyorLicenseNo: string; // "No. 334"
  surveyorAddress: string; // "P.O. BOX CT 9416, CANTONMENTS"
  surveyDate: string; // "24-04-2026"
  regionalSurveyorOffice: string; // "GREATER ACCRA"
  directorOfSurveysDate: string;
  directorOfSurveysName: string; // "KWAME ASAMOAH OWUSU"
  referenceMeridian: string; // "Meridian 1° West.\nNational Grid."
  colorEdge: string; // "#ec4899" (Pink)

  // 4 Grid Lines (Easting Min/Max, Northing Min/Max)
  eastingMin: number; // e.g. 1311000
  eastingMax: number; // e.g. 1312000
  northingMin: number; // e.g. 390000
  northingMax: number; // e.g. 391000
  gridInterval: number; // 1000 or 500

  // Movable Element Positions (px offsets or canvas coordinates)
  tablePosition?: { x: number; y: number };
  northArrowPosition?: { x: number; y: number };

  // Movable Layout & Sheet Margin Framing (Moves layout frame/margins without altering ground coordinates or shifting the plot relative to grid lines)
  layoutShiftX?: number; // Shifts entire grid layout horizontally (px)
  layoutShiftY?: number; // Shifts entire grid layout vertically (px)
  gridMarginTop?: number; // Custom top margin/headroom above grid lines (px, default: 100)
  gridMarginBottom?: number; // Custom bottom margin below grid lines (px, default: 40)
  gridMarginLeft?: number; // Custom left margin (px, default: 60)
  gridMarginRight?: number; // Custom right margin (px, default: 60)

  // Footer Column Widths & Editable Bottom Section Elements
  footerColumnWidths?: [number, number, number]; // e.g. [38, 36, 26] (Column 2 expanded to the right)
  surveyorDeclarationPrefix?: string; // "I,"
  surveyorDots?: string; // "..........................."
  surveyorDeclarationBody?: string; // "licensed surveyor, certify that this plan is faithfully and correctly executed and accurately shows the land within the limits of the description given to me by my client."
  surveyorSignLine?: string; // "..................................................."
  surveyorDateLabel?: string; // "DATE."
  surveyorLicenseLabel?: string; // "LICENSED SURVEYOR NO."
  approvedSealText?: string; // default empty
  approvedHeaderText?: string; // "APPROVED"
  regionalSignLine?: string; // "..................................................."
  forDirectorTitle?: string; // "FOR: DIRECTOR OF SURVEYS"
  regionalSurveyorTitle?: string; // "Regional Surveyor,"

  beacons: BeaconEntry[];
  tieLines?: TieLineEntry[];
  customColumns?: CadastralTableColumn[];
  customRows?: CustomTableRow[];
}

/**
 * Format bearing into 000 00 00 standard (e.g. "057° 36'" or "001° 06'")
 */
export function formatBearingDMS(deg: number, min: number, sec?: number): string {
  const padDeg = (n: number) => Math.abs(Math.floor(n)).toString().padStart(3, '0');
  const padMin = (n: number) => Math.abs(Math.floor(n)).toString().padStart(2, '0');
  const padSec = (n: number) => Math.abs(Math.round(n)).toString().padStart(2, '0');
  if (sec !== undefined && sec > 0) {
    return `${padDeg(deg)}° ${padMin(min)}' ${padSec(sec)}"`;
  }
  return `${padDeg(deg)}° ${padMin(min)}'`;
}

/**
 * Format distance to exactly one decimal place (e.g. "125.4")
 */
export function formatDistanceFt(dist: number): string {
  return (Math.round(dist * 10) / 10).toFixed(1);
}

/**
 * Calculate Whole Circle Bearing (WCB) in Degrees, Minutes, Seconds from (E1, N1) to (E2, N2)
 */
export function calculateBearingAndDistance(
  e1: number,
  n1: number,
  e2: number,
  n2: number
): { bearingDeg: number; bearingMin: number; bearingSec: number; distanceFt: number; bearingFormatted: string } {
  const dE = e2 - e1;
  const dN = n2 - n1;
  const rawDist = Math.sqrt(dE * dE + dN * dN);
  const distanceFt = Math.round(rawDist * 10) / 10; // 1 decimal place

  let rad = Math.atan2(dE, dN);
  let deg = (rad * 180) / Math.PI;
  if (deg < 0) {
    deg += 360;
  }

  const bearingDeg = Math.floor(deg);
  const remainderMinutes = (deg - bearingDeg) * 60;
  const bearingMin = Math.floor(remainderMinutes);
  const bearingSec = Math.round((remainderMinutes - bearingMin) * 60);

  const bearingFormatted = formatBearingDMS(bearingDeg, bearingMin, bearingSec);

  return {
    bearingDeg,
    bearingMin,
    bearingSec,
    distanceFt,
    bearingFormatted,
  };
}

export interface GridLinesResult {
  eastings: number[];
  northings: number[];
  crosshairs: { easting: number; northing: number }[];
  gridEastingMin: number;
  gridEastingMax: number;
  gridNorthingMin: number;
  gridNorthingMax: number;
  totalCellsX: number;
  totalCellsY: number;
}

export interface CadastralScaleOption {
  ratio: number;
  label: string;
  interval: number;
  desc: string;
}

export const CADASTRAL_SCALES: CadastralScaleOption[] = [
  { ratio: 1250, label: '1 : 1,250', interval: 2000, desc: 'Large Detail • 2,000 ft Grid' },
  { ratio: 2500, label: '1 : 2,500', interval: 1000, desc: 'Standard Cadastral • 1,000 ft Grid (Default)' },
  { ratio: 5000, label: '1 : 5,000', interval: 500, desc: 'Medium Scale • 500 ft Grid' },
  { ratio: 10000, label: '1 : 10,000', interval: 250, desc: 'Town / Sector • 250 ft Grid' },
  { ratio: 25000, label: '1 : 25,000', interval: 100, desc: 'District Map • 100 ft Grid' },
  { ratio: 50000, label: '1 : 50,000', interval: 50, desc: 'Regional Sheet • 50 ft Grid' },
  { ratio: 100000, label: '1 : 100,000', interval: 25, desc: 'Territory Overview • 25 ft Grid' },
];

/**
 * Automatically calculate grid interval based on scale ratio.
 * Formula: 1:1,250 -> 2,000 ft, 1:2,500 -> 1,000 ft, 1:5,000 -> 500 ft, 1:10,000 -> 250 ft, etc.
 */
export function getGridIntervalForScale(scaleRatio: number): number {
  switch (scaleRatio) {
    case 1250:
      return 2000;
    case 2500:
      return 1000;
    case 5000:
      return 500;
    case 10000:
      return 250;
    case 25000:
      return 100;
    case 50000:
      return 50;
    case 100000:
      return 25;
    default: {
      const computed = Math.round(2500000 / scaleRatio);
      return Math.max(10, computed);
    }
  }
}

/**
 * Grid cell dimension multipliers for standard paper formats
 */
export function getGridCellCountForPaperSize(paperSize: CadastralPaperSize = 'A4'): { cellsX: number; cellsY: number } {
  switch (paperSize) {
    case 'A3':
      return { cellsX: 2, cellsY: 2 };
    case 'A2':
      return { cellsX: 3, cellsY: 3 };
    case 'A1':
      return { cellsX: 5, cellsY: 5 };
    case 'A0':
      return { cellsX: 7, cellsY: 7 };
    case 'A4':
    default:
      return { cellsX: 1, cellsY: 1 };
  }
}

/**
 * Compute all grid lines and crosshairs based on specified starting/ending eastings & northings.
 * Allows full manual control or automatic calculation.
 */
export function getGridLinesForPaperSize(config: CadastralPlanConfig): GridLinesResult {
  const interval = config.gridInterval || getGridIntervalForScale(config.scaleRatio || 2500);
  const safeInterval = Math.max(5, interval);

  let startE = Math.min(config.eastingMin, config.eastingMax);
  let endE = Math.max(config.eastingMin, config.eastingMax);
  let startN = Math.min(config.northingMin, config.northingMax);
  let endN = Math.max(config.northingMin, config.northingMax);

  // Guarantee at least 1 full grid interval if start and end are equal
  if (endE <= startE) {
    endE = startE + safeInterval;
  }
  if (endN <= startN) {
    endN = startN + safeInterval;
  }

  const eastings: number[] = [];
  for (let e = startE; e <= endE + 0.1; e += safeInterval) {
    eastings.push(Math.round(e));
  }
  // Ensure at least 2 easting lines
  if (eastings.length === 1) {
    eastings.push(Math.round(startE + safeInterval));
    endE = startE + safeInterval;
  }

  const northings: number[] = [];
  for (let n = startN; n <= endN + 0.1; n += safeInterval) {
    northings.push(Math.round(n));
  }
  // Ensure at least 2 northing lines
  if (northings.length === 1) {
    northings.push(Math.round(startN + safeInterval));
    endN = startN + safeInterval;
  }

  const crosshairs: { easting: number; northing: number }[] = [];
  for (const e of eastings) {
    for (const n of northings) {
      crosshairs.push({ easting: e, northing: n });
    }
  }

  const totalCellsX = Math.max(1, eastings.length - 1);
  const totalCellsY = Math.max(1, northings.length - 1);

  return {
    eastings,
    northings,
    crosshairs,
    gridEastingMin: eastings[0],
    gridEastingMax: eastings[eastings.length - 1],
    gridNorthingMin: northings[0],
    gridNorthingMax: northings[northings.length - 1],
    totalCellsX,
    totalCellsY,
  };
}

/**
 * Given beacons, paper size, and scale, compute optimal starting and ending
 * Eastings and Northings so the plot is nicely centralized inside the layout frame.
 */
export function computeGridBoundsForPaperAndScale(
  beacons: { eastingFt: number; northingFt: number }[],
  paperSize: CadastralPaperSize = 'A4',
  scaleRatio: number = 2500,
  customInterval?: number
): {
  eastingMin: number;
  eastingMax: number;
  northingMin: number;
  northingMax: number;
  interval: number;
} {
  const interval = customInterval || getGridIntervalForScale(scaleRatio);
  const { cellsX, cellsY } = getGridCellCountForPaperSize(paperSize);

  if (beacons.length === 0) {
    const defaultCenterE = 1311500;
    const defaultCenterN = 390500;
    const baseE = Math.floor(defaultCenterE / interval) * interval;
    const baseN = Math.floor(defaultCenterN / interval) * interval;
    const extraLeft = Math.floor((cellsX - 1) / 2);
    const extraBottom = Math.floor((cellsY - 1) / 2);
    const startE = baseE - extraLeft * interval;
    const startN = baseN - extraBottom * interval;
    return {
      eastingMin: startE,
      eastingMax: startE + cellsX * interval,
      northingMin: startN,
      northingMax: startN + cellsY * interval,
      interval,
    };
  }

  const eastings = beacons.map((b) => b.eastingFt);
  const northings = beacons.map((b) => b.northingFt);

  const minE = Math.min(...eastings);
  const maxE = Math.max(...eastings);
  const minN = Math.min(...northings);
  const maxN = Math.max(...northings);

  const centerE = (minE + maxE) / 2;
  const centerN = (minN + maxN) / 2;

  // Find nearest grid anchor to center
  const anchorE = Math.floor(centerE / interval) * interval;
  const anchorN = Math.floor(centerN / interval) * interval;

  // Determine span in grid units
  const extraLeft = Math.floor((cellsX - 1) / 2);
  const extraBottom = Math.floor((cellsY - 1) / 2);

  let eastingMin = anchorE - extraLeft * interval;
  let eastingMax = eastingMin + cellsX * interval;
  let northingMin = anchorN - extraBottom * interval;
  let northingMax = northingMin + cellsY * interval;

  // If plot bounds exceed current grid, adjust start/end
  while (minE < eastingMin) {
    eastingMin -= interval;
    eastingMax -= interval;
  }
  while (maxE > eastingMax) {
    eastingMin += interval;
    eastingMax += interval;
  }

  while (minN < northingMin) {
    northingMin -= interval;
    northingMax -= interval;
  }
  while (maxN > northingMax) {
    northingMin += interval;
    northingMax += interval;
  }

  return {
    eastingMin,
    eastingMax,
    northingMin,
    northingMax,
    interval,
  };
}

/**
 * Calculate Polygon Area in Square Feet, Acres, and Hectares using Shoelace formula on Eastings & Northings
 */
export function calculateParcelArea(beacons: { eastingFt: number; northingFt: number }[]): {
  sqFt: number;
  acres: number;
  hectares: number;
  sqMeters: number;
} {
  if (beacons.length < 3) {
    return { sqFt: 0, acres: 0, hectares: 0, sqMeters: 0 };
  }

  let total = 0;
  const n = beacons.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    total += beacons[i].eastingFt * beacons[j].northingFt;
    total -= beacons[j].eastingFt * beacons[i].northingFt;
  }

  const sqFt = Math.abs(total) / 2;
  const acres = sqFt / 43560; // 1 Acre = 43,560 sq ft
  const sqMeters = sqFt * 0.09290304;
  const hectares = acres * 0.404685642;

  return {
    sqFt: Math.round(sqFt * 100) / 100,
    acres: Math.round(acres * 100) / 100,
    hectares: Math.round(hectares * 100) / 100,
    sqMeters: Math.round(sqMeters * 100) / 100,
  };
}

/**
 * Given a set of parcel points, compute the ideal standard 4-grid intersection box.
 * Standard intervals: 1000 ft (Primary) or 500 ft (Intermediate).
 * The plot will be approximately centered inside the square formed by the 4 intersecting grid lines.
 */
export function computeAutoGridIntersection(
  beacons: { eastingFt: number; northingFt: number }[],
  interval: number = 1000
): {
  eastingMin: number;
  eastingMax: number;
  northingMin: number;
  northingMax: number;
  interval: number;
} {
  if (beacons.length === 0) {
    return {
      eastingMin: 1311000,
      eastingMax: 1312000,
      northingMin: 390000,
      northingMax: 391000,
      interval: 1000,
    };
  }

  const eastings = beacons.map((b) => b.eastingFt);
  const northings = beacons.map((b) => b.northingFt);

  const minE = Math.min(...eastings);
  const maxE = Math.max(...eastings);
  const minN = Math.min(...northings);
  const maxN = Math.max(...northings);

  const centerE = (minE + maxE) / 2;
  const centerN = (minN + maxN) / 2;

  const spanE = maxE - minE;
  const spanN = maxN - minN;

  // If span is large, choose interval that encloses it with 4 grid lines
  let usedInterval = interval;
  if (spanE > 900 || spanN > 900) {
    if (interval === 500) usedInterval = 1000;
    else if (interval === 1000 && (spanE > 1800 || spanN > 1800)) usedInterval = 2000;
  }

  // Anchor to standard grid multiples (e.g., multiples of 1000 or 500)
  const baseE = Math.floor(centerE / usedInterval) * usedInterval;
  const baseN = Math.floor(centerN / usedInterval) * usedInterval;

  let eastingMin = baseE;
  let eastingMax = baseE + usedInterval;
  let northingMin = baseN;
  let northingMax = baseN + usedInterval;

  // Verify plot is within this single 4-line cell. If center is biased, adjust
  if (minE < eastingMin) {
    eastingMin -= usedInterval;
    eastingMax -= usedInterval;
  } else if (maxE > eastingMax) {
    eastingMin += usedInterval;
    eastingMax += usedInterval;
  }

  if (minN < northingMin) {
    northingMin -= usedInterval;
    northingMax -= usedInterval;
  } else if (maxN > northingMax) {
    northingMin += usedInterval;
    northingMax += usedInterval;
  }

  return {
    eastingMin,
    eastingMax,
    northingMin,
    northingMax,
    interval: usedInterval,
  };
}

/**
 * Generate boundary schedule data rows from beacons
 */
export function generateBoundarySchedule(beacons: BeaconEntry[]): CadastralBoundaryScheduleRow[] {
  if (beacons.length < 2) return [];

  const rows: CadastralBoundaryScheduleRow[] = [];
  const count = beacons.length;

  for (let i = 0; i < count; i++) {
    const current = beacons[i];
    const next = beacons[(i + 1) % count];

    const { bearingDeg, bearingMin, bearingSec, distanceFt } = calculateBearingAndDistance(
      current.eastingFt,
      current.northingFt,
      next.eastingFt,
      next.northingFt
    );

    rows.push({
      beaconFrom: current.name,
      northingX: current.northingFt,
      eastingY: current.eastingFt,
      bearingDeg,
      bearingMin,
      bearingSec,
      distanceFt,
      beaconTo: next.name,
    });
  }

  return rows;
}
