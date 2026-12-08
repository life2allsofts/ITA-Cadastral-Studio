import React from 'react';
import { wgs84ToGhanaGrid } from './ghanaGrid';
import { GhanaGridConversionResult } from '../types';

export interface SurveyControlPoint {
  id?: string;
  name: string; // e.g. "SGGA C2600 17 6"
  northingFt: number;
  eastingFt: number;
  lat?: number;
  lon?: number;
  role?: 'control' | 'closure';
}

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
  bearingSec?: number;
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

export interface PaperDimensions {
  widthMm: number;
  heightMm: number;
  previewWidthPx: number;
  previewHeightPx: number;
  aspectRatio: number;
  name: string;
}

export const PAPER_DIMENSIONS: Record<CadastralPaperSize, PaperDimensions> = {
  A4: { widthMm: 210, heightMm: 297, previewWidthPx: 794, previewHeightPx: 1123, aspectRatio: 210 / 297, name: 'A4 (210 × 297 mm)' },
  A3: { widthMm: 297, heightMm: 420, previewWidthPx: 1123, previewHeightPx: 1587, aspectRatio: 297 / 420, name: 'A3 (297 × 420 mm)' },
  A2: { widthMm: 420, heightMm: 594, previewWidthPx: 1587, previewHeightPx: 2245, aspectRatio: 420 / 594, name: 'A2 (420 × 594 mm)' },
  A1: { widthMm: 594, heightMm: 841, previewWidthPx: 2245, previewHeightPx: 3179, aspectRatio: 594 / 841, name: 'A1 (594 × 841 mm)' },
  A0: { widthMm: 841, heightMm: 1189, previewWidthPx: 3179, previewHeightPx: 4494, aspectRatio: 841 / 1189, name: 'A0 (841 × 1189 mm)' },
};

export function getPaperDimensions(paperSize: CadastralPaperSize = 'A4'): PaperDimensions {
  return PAPER_DIMENSIONS[paperSize] || PAPER_DIMENSIONS.A4;
}

// Cadastral Layout and Drafting Constants (v3.3.7)
export const DEFAULT_LAYOUT_LENGTH_FT = 2253; // Length (horizontal) of Site Plan layout: 2,253 feet
export const DEFAULT_LAYOUT_WIDTH_FT = 1534;  // Width (vertical) of Site Plan layout: 1,534 feet
export const DEFAULT_GRID_TEXT_HEIGHT = 20;   // Default Grid text height: 20 (ft / CAD units)
export const DEFAULT_CORNER_TEXT_HEIGHT = 10; // Default Plot corner labels text height: 10 (ft / CAD units)
export const DEFAULT_TABLE_TEXT_HEIGHT = 10;  // Default Plan Data Table text height: 10 (ft / CAD units, v3.3.5)
export const DEFAULT_FOOTNOTE_TEXT = 'NB: COORDINATES ARE BASED ON NEW CORS'; // Default CORS coordinate footnote (v3.3.5)
export const DEFAULT_REFERENCE_MERIDIAN = 'Bearings referred to\nMeridian 1° West\nNational Grid';

export type CadastralGridLineStyle = 'border_trimmed' | 'edge_ticks';
export type Truncated500FtMode = 'auto' | 'always' | 'off';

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

  // Parcel Interior Fill (v3.2.3: No fill by default, user selectable fill or no fill)
  fillParcel?: boolean; // false by default (no fill)
  fillColor?: string; // default: '#fdf2f8' (pink tint)
  fillOpacity?: number; // default: 0.5

  // 4 Grid Lines (Easting Min/Max, Northing Min/Max)
  eastingMin: number; // e.g. 1311000
  eastingMax: number; // e.g. 1312000
  northingMin: number; // e.g. 390000
  northingMax: number; // e.g. 391000
  gridInterval: number; // 1000 or 500

  // Grid Lines and Grid Values Visibility (v3.2.0: Hidden by default, shown only when toggled on)
  showGridLines?: boolean; // false by default
  showGridValues?: boolean; // false by default

  // Grid Line Style & Truncated 500 ft Index Grid Mode
  gridLineStyle?: CadastralGridLineStyle; // 'border_trimmed' (Technical Guidelines recommended) | 'edge_ticks' (classic)
  truncated500FtMode?: Truncated500FtMode; // 'auto' (default: captures 500 ft index line when shifted) | 'always' | 'off'

  // Grid Lock (Prevents accidental movement of layout and grid values)
  isGridLocked?: boolean;

  // Movable Element Positions (px offsets or canvas coordinates)
  tablePosition?: { x: number; y: number };
  northArrowPosition?: { x: number; y: number };

  // Plan Data Table Formatting & Corner-Adjustable Scaling Options (v3.3.5)
  tableCustomWidth?: number; // Custom table width in px (adjustable left/right via handles)
  tableCustomScale?: number; // Custom scale factor for text height and row padding (auto-computed from width or user-scaled, default: 1.0)
  tableVerticalScale?: number; // Custom vertical height/row-spacing scale factor (adjustable up/down via top/bottom/corner handles, default: 1.0)
  tableCustomHeight?: number; // Custom minimum table height in px (adjustable up/down via top/bottom/corner handles)
  tableTextHeight?: number; // Text height of plan data table: default 10 (v3.3.5)
  tableDistanceDecimals?: number; // 0, 1, 2, 3, 4 (default: 1)
  tableDistanceShowUnit?: boolean; // Whether to append foot mark (') on distances (e.g. 543.5')
  tableBearingFormat?: 'dm' | 'dm_dec' | 'dms' | 'dms_dec' | 'deg_dec'; // 'dm' (056°01' no decimals default), 'dm_dec' (056°01.3'), 'dms' (056°01'15"), 'dms_dec', 'deg_dec'
  tableBearingDecimals?: number; // Decimal places for bearing when format with decimals is selected (0, 1, 2, 3; default: 1)

  // Movable Layout & Sheet Margin Framing (Moves layout frame/margins without altering ground coordinates or shifting the plot relative to grid lines)
  layoutShiftX?: number; // Shifts entire grid layout horizontally (px)
  layoutShiftY?: number; // Shifts entire grid layout vertically (px)
  gridMarginTop?: number; // Custom top margin/headroom above grid lines (px, default: 165+ with assigned distance from Plan Data Table)
  gridMarginBottom?: number; // Custom bottom margin below grid lines (px, default: 40)
  gridMarginLeft?: number; // Custom left margin (px, default: 60)
  gridMarginRight?: number; // Custom right margin (px, default: 60)

  // Site Plan Layout Dimensions (v3.3.3: 2253 ft by 1534 ft by default, adjustable in settings)
  layoutLengthFt?: number; // Length (horizontal) of layout: default 2253 ft
  layoutWidthFt?: number;  // Width (vertical) of layout: default 1534 ft

  // Cadastral Drafting Text Heights & Font Types (v3.3.3)
  gridTextHeight?: number; // Text height of coordinate grid numbers: default 20 (ft / CAD units)
  cornerTextHeight?: number; // Text height of plot corner beacon labels: default 10 (ft / CAD units)
  fontFamily?: string; // Global or default plan sheet font family
  gridFontFamily?: string; // Font family for coordinate grid numbers
  cornerFontFamily?: string; // Font family for plot corner beacon labels

  // Movable Grid Coordinate Text & Extension Controls (v3.1.6)
  gridTextOffsets?: Record<string, { x: number; y: number }>; // Custom px offsets for specific grid labels (e.g. top_1311000, left_390000)
  gridLineExtension?: number; // Custom extension/overshoot of grid lines beyond neatline (px, default: 14)
  extendGridLinesToText?: boolean; // When true, grid line ends automatically extend to touch/hit the grid coordinate texts
  selectedGridTextRef?: string | null; // Selected grid text reference identifier

  // Footer Column Widths & Editable Bottom Section Elements
  footerColumnWidths?: [number, number, number]; // [56, 18, 26] (Surveyor 56%, Approved Seal 18%, Approved By 26%)
  surveyorDeclarationPrefix?: string; // "I,"
  surveyorDots?: string; // "..........................." (omitted in standard layout)
  surveyorDeclarationBody?: string; // "licensed surveyor, certify that this plan is faithfully and correctly executed and accurately shows the land within the limits of the description given to me by my client."
  surveyorSignLine?: string; // "..................................................."
  surveyorDateLabel?: string; // "DATE."
  surveyorLicenseLabel?: string; // "LICENSED SURVEYOR NO."
  approvedSealTitle?: string; // "APPROVED SEAL"
  approvedSealText?: string; // default empty
  approvedHeaderText?: string; // "APPROVED BY"
  regionalSignLine?: string; // "..................................................."
  forDirectorTitle?: string; // "FOR: DIRECTOR OF SURVEYS"
  regionalSurveyorTitle?: string; // "Regional Surveyor,"
  footnoteText?: string; // "NB: COORDINATES ARE BASED ON NEW CORS" (Footnote placed right above the footer, v3.3.5)

  // Regional Number (v3.2.9: e.g. "SGGA B1258/26" for beacon "SGGA B1258/26/1")
  regionalNumber?: string;

  // Boundary Line & Edging Configuration (v3.2.9: normal or peg and dot, black by default, edge red by default with small offset into plot)
  boundaryLineType?: 'normal' | 'peg_and_dot' | 'dashed';
  boundaryLineColor?: string; // Default: "#000000"
  boundaryEdgeColor?: string; // Default: "#ef4444" (Red)
  showBoundaryEdge?: boolean; // Default: true
  boundaryEdgeOffset?: number; // Inset offset in SVG pixels (default: 3.5)

  // Diagram of Survey (Not to Scale) & Geodetic Control Stations
  controlPoint?: SurveyControlPoint | null;
  closurePoint?: SurveyControlPoint | null;
  showDiagramOfSurvey?: boolean;
  diagramViewMode?: 'site-plan' | 'diagram' | 'side-by-side';
  includeControlInPlanData?: boolean;
  diagramShowRayArrows?: boolean;
  diagramShowDoubleArrows?: boolean;
  diagramShowRayLabels?: boolean;
  diagramScaleMultiplier?: number;
  diagramPlotOffsetX?: number; // manual nudge in diagram px
  diagramPlotOffsetY?: number; // manual nudge in diagram px
  diagramControlOffsetX?: number; // manual nudge of control station in diagram px
  diagramControlOffsetY?: number; // manual nudge of control station in diagram px
  diagramClosureOffsetX?: number; // manual nudge of closure station in diagram px
  diagramClosureOffsetY?: number; // manual nudge of closure station in diagram px
  diagramControlLabelOffsetX?: number;
  diagramControlLabelOffsetY?: number;
  diagramClosureLabelOffsetX?: number;
  diagramClosureLabelOffsetY?: number;
  diagramCornerLabelOffsets?: Record<string, { x: number; y: number }>;

  beacons: BeaconEntry[];
  tieLines?: TieLineEntry[];
  customColumns?: CadastralTableColumn[];
  customRows?: CustomTableRow[];
  roads?: RoadReservation[];
}

export type RoadReservationType = 'access' | 'main' | 'service' | 'footpath' | 'drainage' | 'custom';
export type RoadOffsetSide = 'inner' | 'outer';

export interface RoadPresetConfig {
  name: string;
  defaultWidthFt: number;
  type: RoadReservationType;
  fillColor: string;
  strokeColor: string;
}

export const ROAD_PRESETS: Record<RoadReservationType, RoadPresetConfig> = {
  access: {
    name: 'Access Road',
    defaultWidthFt: 50,
    type: 'access',
    fillColor: 'transparent',
    strokeColor: '#0f172a',
  },
  main: {
    name: 'Main Road',
    defaultWidthFt: 100,
    type: 'main',
    fillColor: 'transparent',
    strokeColor: '#0f172a',
  },
  service: {
    name: 'Service Road',
    defaultWidthFt: 30,
    type: 'service',
    fillColor: 'transparent',
    strokeColor: '#0f172a',
  },
  footpath: {
    name: 'Footpath',
    defaultWidthFt: 10,
    type: 'footpath',
    fillColor: 'transparent',
    strokeColor: '#0f172a',
  },
  drainage: {
    name: 'Drainage',
    defaultWidthFt: 15,
    type: 'drainage',
    fillColor: 'transparent',
    strokeColor: '#0f172a',
  },
  custom: {
    name: 'Custom Road',
    defaultWidthFt: 50,
    type: 'custom',
    fillColor: 'transparent',
    strokeColor: '#0f172a',
  },
};

export interface RoadReservation {
  id: string;
  name: string;
  type: RoadReservationType;
  fromBeaconId: string;
  toBeaconId: string;
  widthFt: number;
  side: RoadOffsetSide;
  color?: string;
  fillColor?: string;

  // Ghana Cadastral Road Standards:
  // - Proposed Road: No label shown (just a line and space)
  // - Urban Road: Surveyor-provided road name label only (no "ACCESS ROAD - 50 FT" text)
  roadCategory?: 'proposed' | 'urban';
  label?: string; // Custom urban road name (e.g. "RING ROAD CENTRAL", "ACCRA ROAD")
  extensionFt?: number; // Extension beyond plot corners (0 = ends at plot, >0 = continuous road)
  extendStartFt?: number; // Specific extension at start beacon (ft)
  extendEndFt?: number; // Specific extension at end beacon (ft)
  showCenterline?: boolean; // Optional centerline (default false for clean line & space)
}

/**
 * Determines the effective label to display along the road.
 * Ghana Cadastral Standard:
 * - Proposed roads: NO label (empty string).
 * - Urban roads: Custom road name only (e.g. "RING ROAD CENTRAL"). Never generic "ACCESS ROAD - 50 feet".
 */
export function getEffectiveRoadLabel(road: RoadReservation): string {
  if (road.roadCategory === 'proposed') {
    return '';
  }
  if (road.label !== undefined) {
    return road.label.trim();
  }
  if (road.roadCategory === 'urban') {
    return (road.name || '').trim();
  }
  // Generic preset names are never displayed as urban labels
  const genericNames = [
    'access road',
    'main road',
    'service road',
    'footpath',
    'drainage',
    'custom road',
    'proposed road',
  ];
  if (!road.name || genericNames.includes(road.name.trim().toLowerCase())) {
    return '';
  }
  return road.name.trim();
}

export interface ComputedRoadGeometry {
  road: RoadReservation;
  fromBeacon: BeaconEntry;
  toBeacon: BeaconEntry;
  lengthFt: number;
  bearingDeg: number;
  bearingMin: number;
  bearingSec: number;
  bearingFormatted: string;
  widthFt: number;
  side: RoadOffsetSide;
  sqFt: number;
  acres: number;
  hectares: number;
  polygonCoords: [
    { eastingFt: number; northingFt: number },
    { eastingFt: number; northingFt: number },
    { eastingFt: number; northingFt: number },
    { eastingFt: number; northingFt: number }
  ];
  offsetLine: {
    start: { eastingFt: number; northingFt: number };
    end: { eastingFt: number; northingFt: number };
    extendedStart: { eastingFt: number; northingFt: number };
    extendedEnd: { eastingFt: number; northingFt: number };
  };
  centerline: {
    start: { eastingFt: number; northingFt: number };
    end: { eastingFt: number; northingFt: number };
    extendedStart: { eastingFt: number; northingFt: number };
    extendedEnd: { eastingFt: number; northingFt: number };
  };
  extendStartFt: number;
  extendEndFt: number;
  isExtended: boolean;
  effectiveLabel: string;
}

export interface RoadAreaBreakdown {
  grossSqFt: number;
  grossAcres: number;
  grossHectares: number;
  roadSqFt: number;
  roadAcres: number;
  roadHectares: number;
  netSqFt: number;
  netAcres: number;
  netHectares: number;
  innerRoadSqFt: number;
  innerRoadAcres: number;
  outerRoadSqFt: number;
  outerRoadAcres: number;
}

/**
 * Format bearing into 000 00 00 standard (e.g. "057° 36'" or "001° 06'")
 */
/**
 * Format bearing into 000°00' standard (e.g. "056°01'" or "056°01'15\"")
 */
export function formatBearingDMS(deg: number, min: number, sec?: number, dxfEscape: boolean = false): string {
  const padDeg = (n: number) => Math.abs(Math.floor(n)).toString().padStart(3, '0');
  const padMin = (n: number) => Math.abs(Math.floor(n)).toString().padStart(2, '0');
  const padSec = (n: number) => Math.abs(Math.round(n)).toString().padStart(2, '0');
  const degSymbol = dxfEscape ? '%%d' : '°';
  if (sec !== undefined && sec > 0) {
    return `${padDeg(deg)}${degSymbol}${padMin(min)}'${padSec(sec)}"`;
  }
  return `${padDeg(deg)}${degSymbol}${padMin(min)}'`;
}

/**
 * Format bearing according to configuration:
 *  - 'dm' [DEFAULT]: Degree, minutes WITHOUT decimals as in 056°01'
 *  - 'dm_dec': Degree, minutes WITH decimals as in 056°01.3' (or configurable dp)
 *  - 'dms': Degree, minutes, seconds as in 056°01'15"
 *  - 'dms_dec': Degree, minutes, seconds with decimals as in 056°01'15.2"
 *  - 'deg_dec': Decimal degrees as in 056.021°
 */
export function formatBearingCustom(
  deg: number,
  min: number,
  sec?: number,
  format: 'dm' | 'dm_dec' | 'dms' | 'dms_dec' | 'deg_dec' | string = 'dm',
  decimals?: number,
  dxfEscape: boolean = false
): string {
  const padDeg = (n: number) => Math.abs(Math.floor(n)).toString().padStart(3, '0');
  const padMin = (n: number) => Math.abs(Math.floor(n)).toString().padStart(2, '0');
  const padSec = (n: number) => Math.abs(Math.round(n)).toString().padStart(2, '0');
  const degSymbol = dxfEscape ? '%%d' : '°';

  const rawDeg = Math.abs(deg) || 0;
  const rawMin = Math.abs(min) || 0;
  const rawSec = Math.abs(sec || 0);

  // Decimal Degrees
  if (format === 'deg_dec') {
    const totalDeg = rawDeg + rawMin / 60 + rawSec / 3600;
    const dp = decimals !== undefined ? Math.max(1, Math.min(6, decimals)) : 3;
    const fixed = totalDeg.toFixed(dp);
    const parts = fixed.split('.');
    return `${padDeg(Number(parts[0]))}.${parts[1]}${degSymbol}`;
  }

  // Standard DMS (No seconds decimal)
  if (format === 'dms') {
    const s = Math.round(rawSec);
    const m = rawMin + Math.floor(s / 60);
    const finalSec = s % 60;
    const finalMin = m % 60;
    const finalDeg = (rawDeg + Math.floor(m / 60)) % 360;
    return `${padDeg(finalDeg)}${degSymbol}${padMin(finalMin)}'${padSec(finalSec)}"`;
  }

  // DMS with decimal seconds
  if (format === 'dms_dec') {
    const dp = decimals !== undefined ? Math.max(1, Math.min(4, decimals)) : 1;
    const secStr = rawSec.toFixed(dp);
    const [secWhole, secFrac] = secStr.split('.');
    return `${padDeg(rawDeg)}${degSymbol}${padMin(rawMin)}'${secWhole.padStart(2, '0')}.${secFrac}"`;
  }

  // Degree, Minutes WITH decimal places on minutes (e.g. 056°01.3')
  if (format === 'dm_dec') {
    const dp = decimals !== undefined ? Math.max(1, Math.min(4, decimals)) : 1;
    const totalMin = rawMin + rawSec / 60;
    const minStr = totalMin.toFixed(dp);
    const [minWhole, minFrac] = minStr.split('.');
    return `${padDeg(rawDeg)}${degSymbol}${minWhole.padStart(2, '0')}.${minFrac}'`;
  }

  // Default: 'dm' (Degree, minutes WITHOUT decimals as in 056°01')
  return `${padDeg(rawDeg)}${degSymbol}${padMin(rawMin)}'`;
}

/**
 * Format distance according to custom decimal places (e.g. 0, 1, 2, 3, 4)
 * Default is 1 decimal place (e.g. "543.5" or "543.5'").
 */
export function formatDistanceCustom(dist: number, decimals: number = 1, showUnit: boolean = false): string {
  if (isNaN(dist)) return (0).toFixed(Math.max(0, Math.min(6, decimals))) + (showUnit ? "'" : '');
  const val = dist.toFixed(Math.max(0, Math.min(6, decimals)));
  return showUnit ? `${val}'` : val;
}

/**
 * Format distance to exactly one decimal place (e.g. "125.4")
 */
export function formatDistanceFt(dist: number): string {
  return (Math.round(dist * 10) / 10).toFixed(1);
}

/**
 * Calculate Whole Circle Bearing (WCB) in Degrees, Minutes, Seconds from (E1, N1) to (E2, N2)
 * Default bearingFormatted is Degree, minutes without decimals as in 056°01'.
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
  const distanceFt = Math.round(rawDist * 10) / 10; // 1 decimal place by default

  let rad = Math.atan2(dE, dN);
  let deg = (rad * 180) / Math.PI;
  if (deg < 0) {
    deg += 360;
  }

  const bearingDeg = Math.floor(deg);
  const remainderMinutes = (deg - bearingDeg) * 60;
  const bearingMin = Math.floor(remainderMinutes);
  const bearingSec = Math.round((remainderMinutes - bearingMin) * 60);

  // Default: Degree, minutes without decimals as in 056°01' (v3.3.4 standard)
  const bearingFormatted = formatBearingCustom(bearingDeg, bearingMin, bearingSec, 'dm');

  return {
    bearingDeg,
    bearingMin,
    bearingSec,
    distanceFt,
    bearingFormatted,
  };
}

export interface TruncatedGridLine {
  value: number;
  isIndexGrid: boolean;
  /** Maximum inward stub length (ft) extending inside the bounding grid line without crossing the plot */
  minSideStubFt: number;
  maxSideStubFt: number;
}

export interface GridLinesResult {
  eastings: number[];
  northings: number[];
  truncatedEastings: TruncatedGridLine[];
  truncatedNorthings: TruncatedGridLine[];
  crosshairs: { easting: number; northing: number }[];
  gridEastingMin: number;
  gridEastingMax: number;
  gridNorthingMin: number;
  gridNorthingMax: number;
  totalCellsX: number;
  totalCellsY: number;
}

/**
 * Subtract 1D gap intervals [gStart, gEnd] from a base line segment [start, end].
 * Used in both SVG Canvas and DXF/DWG export to cleanly trim grid lines around coordinate labels.
 */
export function computeTrimmedSegments1D(
  start: number,
  end: number,
  gaps: Array<[number, number]>
): Array<[number, number]> {
  const segStart = Math.min(start, end);
  const segEnd = Math.max(start, end);
  if (segEnd - segStart <= 1e-6) return [];

  let segments: Array<[number, number]> = [[segStart, segEnd]];
  const sortedGaps = gaps
    .map(([a, b]): [number, number] => [Math.min(a, b), Math.max(a, b)])
    .filter(([a, b]) => b > a)
    .sort((a, b) => a[0] - b[0]);

  for (const [gStart, gEnd] of sortedGaps) {
    const nextSegments: Array<[number, number]> = [];
    for (const [s0, s1] of segments) {
      if (gEnd <= s0 || gStart >= s1) {
        nextSegments.push([s0, s1]);
      } else {
        if (gStart > s0 + 1e-6) {
          nextSegments.push([s0, gStart]);
        }
        if (gEnd < s1 - 1e-6) {
          nextSegments.push([gEnd, s1]);
        }
      }
    }
    segments = nextSegments;
  }

  return segments.filter(([a, b]) => b - a > 1e-3);
}

export interface CadastralScaleOption {
  ratio: number;
  label: string;
  interval: number;
  desc: string;
}

export const CADASTRAL_SCALES: CadastralScaleOption[] = [
  { ratio: 1250, label: '1 : 1,250', interval: 1000, desc: 'Large Detail • 1,000 ft Grid (Standard)' },
  { ratio: 2500, label: '1 : 2,500', interval: 1000, desc: 'Standard Cadastral • 1,000 ft Grid (Default)' },
  { ratio: 5000, label: '1 : 5,000', interval: 1000, desc: 'Medium Scale • 1,000 ft Grid' },
  { ratio: 10000, label: '1 : 10,000', interval: 1000, desc: 'Town / Sector • 1,000 ft Grid' },
  { ratio: 25000, label: '1 : 25,000', interval: 1000, desc: 'District Map • 1,000 ft Grid' },
  { ratio: 50000, label: '1 : 50,000', interval: 1000, desc: 'Regional Sheet • 1,000 ft Grid' },
  { ratio: 100000, label: '1 : 100,000', interval: 1000, desc: 'Territory Overview • 1,000 ft Grid' },
];

/**
 * Cadastral grid interval helper. Defaults to 1,000 ft for all cadastral plans.
 */
export function getGridIntervalForScale(scaleRatio: number): number {
  // 1,000 ft is the Ghana Technical Guidelines (2008) default interval for cadastral plans
  return 1000;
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
 * Compute default layout dimensions (ft) from A4 base (2,253 ft × 1,534 ft)
 * scaled automatically by the number of Easting (horizontal) and Northing (vertical) grid intervals:
 * - A4 (1×1 grid): 2,253 × 1,534 ft (1×)
 * - A3 (2×2 grid): 4,506 × 3,068 ft (2×)
 * - A2 (3×3 grid): 6,759 × 4,602 ft (3×)
 * - A1 (5×5 grid): 11,265 × 7,670 ft (5×)
 * - A0 (7×7 grid): 15,771 × 10,738 ft (7×)
 */
export function getLayoutDimensionsForGrid(
  paperSize: CadastralPaperSize = 'A4',
  totalCellsX?: number,
  totalCellsY?: number,
  orientation: 'portrait' | 'landscape' = 'portrait'
): {
  layoutLengthFt: number;
  layoutWidthFt: number;
  cellsX: number;
  cellsY: number;
  multiplier: number;
} {
  const paperCells = getGridCellCountForPaperSize(paperSize);
  const cellsX = Math.max(1, totalCellsX ?? paperCells.cellsX);
  const cellsY = Math.max(1, totalCellsY ?? paperCells.cellsY);
  const multLength = orientation === 'landscape' ? cellsX : cellsY;
  const multWidth = orientation === 'landscape' ? cellsY : cellsX;
  return {
    layoutLengthFt: Math.round(DEFAULT_LAYOUT_LENGTH_FT * multLength),
    layoutWidthFt: Math.round(DEFAULT_LAYOUT_WIDTH_FT * multWidth),
    cellsX,
    cellsY,
    multiplier: Math.max(cellsX, cellsY),
  };
}

/**
 * Dimensions and scaling factor for the Cadastral Map SVG Canvas inside the sheet layout for each standard paper size
 */
export function getMapBoxDimensionsForPaper(paperSize: CadastralPaperSize = 'A4'): {
  mapBoxWidth: number;
  mapBoxHeight: number;
  scaleFactor: number;
} {
  switch (paperSize) {
    case 'A3':
      return { mapBoxWidth: 960, mapBoxHeight: 900, scaleFactor: 1.414 };
    case 'A2':
      return { mapBoxWidth: 1400, mapBoxHeight: 1300, scaleFactor: 2.0 };
    case 'A1':
      return { mapBoxWidth: 2000, mapBoxHeight: 1880, scaleFactor: 2.828 };
    case 'A0':
      return { mapBoxWidth: 2860, mapBoxHeight: 2700, scaleFactor: 4.0 };
    case 'A4':
    default:
      return { mapBoxWidth: 640, mapBoxHeight: 600, scaleFactor: 1.0 };
  }
}

export function getPaperScaleRatio(paperSize: CadastralPaperSize = 'A4'): number {
  switch (paperSize) {
    case 'A3':
      return 1.414;
    case 'A2':
      return 2.0;
    case 'A1':
      return 2.828;
    case 'A0':
      return 4.0;
    case 'A4':
    default:
      return 1.0;
  }
}

/**
 * Compute all grid lines and crosshairs based on specified starting/ending eastings & northings.
 * Allows full manual control or automatic calculation.
 */
export function getGridLinesForPaperSize(config: CadastralPlanConfig): GridLinesResult {
  const interval = config.gridInterval || getGridIntervalForScale(config.scaleRatio || 2500);
  const safeInterval = Math.max(5, interval);

  const hasExplicitE = Number.isFinite(config.eastingMin) && Number.isFinite(config.eastingMax);
  const hasExplicitN = Number.isFinite(config.northingMin) && Number.isFinite(config.northingMax);

  let startE = hasExplicitE
    ? Math.min(config.eastingMin, config.eastingMax)
    : (config.beacons && config.beacons.length > 0
        ? Math.floor(Math.min(...config.beacons.map((b) => b.eastingFt)) / safeInterval) * safeInterval
        : 900000);
  let endE = hasExplicitE
    ? Math.max(config.eastingMin, config.eastingMax)
    : (config.beacons && config.beacons.length > 0
        ? Math.ceil(Math.max(...config.beacons.map((b) => b.eastingFt)) / safeInterval) * safeInterval
        : startE + safeInterval);

  let startN = hasExplicitN
    ? Math.min(config.northingMin, config.northingMax)
    : (config.beacons && config.beacons.length > 0
        ? Math.floor(Math.min(...config.beacons.map((b) => b.northingFt)) / safeInterval) * safeInterval
        : 100000);
  let endN = hasExplicitN
    ? Math.max(config.northingMin, config.northingMax)
    : (config.beacons && config.beacons.length > 0
        ? Math.ceil(Math.max(...config.beacons.map((b) => b.northingFt)) / safeInterval) * safeInterval
        : startN + safeInterval);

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

  const gridEastingMin = eastings[0];
  const gridEastingMax = eastings[eastings.length - 1];
  const gridNorthingMin = northings[0];
  const gridNorthingMax = northings[northings.length - 1];

  // Intermediate 500 ft / index grid lines (truncated cleanly so they NEVER cross the plot)
  const truncatedEastings: TruncatedGridLine[] = [];
  const truncatedNorthings: TruncatedGridLine[] = [];
  const mode500 = config.truncated500FtMode || 'auto';

  if (mode500 !== 'off' && safeInterval >= 800) {
    const rawPlotBeacons = (config.beacons || []).filter((b) => !isControlStationName(b.name, config));
    const plotBeacons = rawPlotBeacons.length >= 2 ? rawPlotBeacons : (config.beacons || []);
    const hasPlot = plotBeacons.length > 0;
    const plotMinE = hasPlot ? Math.min(...plotBeacons.map((b) => b.eastingFt)) : gridEastingMin + safeInterval * 0.25;
    const plotMaxE = hasPlot ? Math.max(...plotBeacons.map((b) => b.eastingFt)) : gridEastingMax - safeInterval * 0.25;
    const plotMinN = hasPlot ? Math.min(...plotBeacons.map((b) => b.northingFt)) : gridNorthingMin + safeInterval * 0.25;
    const plotMaxN = hasPlot ? Math.max(...plotBeacons.map((b) => b.northingFt)) : gridNorthingMax - safeInterval * 0.25;

    const nominalStubFt = Math.min(55, safeInterval * 0.055);
    const clearanceFt = 20;

    for (let i = 0; i < eastings.length - 1; i++) {
      const midE = Math.round((eastings[i] + eastings[i + 1]) / 2);
      const isIndexGrid = midE % 1000 === 0;
      const isShifted500 = eastings[i] % 1000 !== 0;

      if (mode500 === 'always' || (isShifted500 && isIndexGrid)) {
        let minSideStubFt = nominalStubFt; // bottom (gridNorthingMin upward)
        let maxSideStubFt = nominalStubFt; // top (gridNorthingMax downward)

        if (hasPlot && midE >= plotMinE - clearanceFt && midE <= plotMaxE + clearanceFt) {
          minSideStubFt = Math.min(minSideStubFt, Math.max(0, plotMinN - gridNorthingMin - clearanceFt));
          maxSideStubFt = Math.min(maxSideStubFt, Math.max(0, gridNorthingMax - plotMaxN - clearanceFt));
        }

        truncatedEastings.push({
          value: midE,
          isIndexGrid,
          minSideStubFt,
          maxSideStubFt,
        });
      }
    }

    for (let i = 0; i < northings.length - 1; i++) {
      const midN = Math.round((northings[i] + northings[i + 1]) / 2);
      const isIndexGrid = midN % 1000 === 0;
      const isShifted500 = northings[i] % 1000 !== 0;

      if (mode500 === 'always' || (isShifted500 && isIndexGrid)) {
        let minSideStubFt = nominalStubFt; // left (gridEastingMin rightward)
        let maxSideStubFt = nominalStubFt; // right (gridEastingMax leftward)

        if (hasPlot && midN >= plotMinN - clearanceFt && midN <= plotMaxN + clearanceFt) {
          minSideStubFt = Math.min(minSideStubFt, Math.max(0, plotMinE - gridEastingMin - clearanceFt));
          maxSideStubFt = Math.min(maxSideStubFt, Math.max(0, gridEastingMax - plotMaxE - clearanceFt));
        }

        truncatedNorthings.push({
          value: midN,
          isIndexGrid,
          minSideStubFt,
          maxSideStubFt,
        });
      }
    }
  }

  return {
    eastings,
    northings,
    truncatedEastings,
    truncatedNorthings,
    crosshairs,
    gridEastingMin,
    gridEastingMax,
    gridNorthingMin,
    gridNorthingMax,
    totalCellsX,
    totalCellsY,
  };
}

export interface AutoCentralizationResult {
  eastingMin: number;
  eastingMax: number;
  northingMin: number;
  northingMax: number;
  interval: number;
  plotExtents: {
    minE: number;
    maxE: number;
    minN: number;
    maxN: number;
  };
  plotCenter: {
    easting: number;
    northing: number;
  };
  nearestGridIntersection: {
    easting: number;
    northing: number;
  };
  cellsX: number;
  cellsY: number;
}

/**
 * Given beacons, paper size, and scale, compute optimal starting and ending
 * Eastings and Northings so the plot is accurately centralized inside the layout frame.
 *
 * Ghana Technical Guidelines (2008) 500-ft Centralization Logic:
 * - Standard 1,000 ft grid lines are evaluated first; when a plot is not reasonably centered
 *   within 4 standard grid lines (or straddles/crowds a grid line), centralization snaps bounds
 *   to fixed 500 ft multiples (e.g. 901600..902600 -> 901500..902500) so the plot sits near
 *   the center while intermediate 1,000 ft index grid lines (like 902000) are captured as truncated stubs.
 */
export function computeGridBoundsForPaperAndScale(
  beacons: { eastingFt: number; northingFt: number }[],
  paperSize: CadastralPaperSize = 'A4',
  scaleRatio: number = 2500,
  customInterval?: number
): AutoCentralizationResult {
  const interval = Math.max(10, customInterval || 1000);

  if (beacons.length === 0) {
    const defaultCenterE = 1311500;
    const defaultCenterN = 390500;
    const startE = Math.floor(defaultCenterE / interval) * interval;
    const startN = Math.floor(defaultCenterN / interval) * interval;
    return {
      eastingMin: startE,
      eastingMax: startE + interval,
      northingMin: startN,
      northingMax: startN + interval,
      interval,
      plotExtents: { minE: defaultCenterE, maxE: defaultCenterE, minN: defaultCenterN, maxN: defaultCenterN },
      plotCenter: { easting: defaultCenterE, northing: defaultCenterN },
      nearestGridIntersection: { easting: startE, northing: startN },
      cellsX: 1,
      cellsY: 1,
    };
  }

  // 1. Find plot extents (min/max Easting and Northing)
  const eastings = beacons.map((b) => b.eastingFt);
  const northings = beacons.map((b) => b.northingFt);

  const minE = Math.min(...eastings);
  const maxE = Math.max(...eastings);
  const minN = Math.min(...northings);
  const maxN = Math.max(...northings);

  // 2. Calculate plot center
  const centerE = (minE + maxE) / 2;
  const centerN = (minN + maxN) / 2;
  const spanE = maxE - minE;
  const spanN = maxN - minN;

  // 3. Determine target cells based on paper size and parcel extent
  const paperCells = getGridCellCountForPaperSize(paperSize);
  let targetCellsX = Math.max(paperCells.cellsX, Math.ceil(spanE / interval) || 1);
  // Ensure enough vertical cells are allocated so there is always sufficient room for the 900 ft table (~240 ft height + 100 ft buffer)
  let targetCellsY = Math.max(paperCells.cellsY, Math.ceil(spanN / interval) || 1);
  if (targetCellsY * interval - spanN < 360) {
    targetCellsY = Math.max(targetCellsY, Math.ceil((spanN + 380) / interval) || 1);
  }

  const pickSnappedOrigin = (
    rawMin: number,
    plotMin: number,
    plotMax: number,
    totalSpan: number,
    step: number,
    desiredCenter: number
  ): { min: number; max: number } | null => {
    const rounded = Math.round(rawMin / step) * step;
    const candidates = [rounded, rounded - step, rounded + step, rounded - 2 * step, rounded + 2 * step];
    const valid = candidates.filter((c) => c <= plotMin && c + totalSpan >= plotMax);
    if (valid.length === 0) return null;
    valid.sort((a, b) => {
      const scoreA = Math.abs(a + totalSpan / 2 - desiredCenter);
      const scoreB = Math.abs(b + totalSpan / 2 - desiredCenter);
      return scoreA - scoreB;
    });
    return { min: valid[0], max: valid[0] + totalSpan };
  };

  // 4. Generate Easting grid bounds snapped to fixed 500 ft increments (e.g. 901600 -> 901500..902500)
  const stepE = interval >= 1000 ? 500 : interval >= 500 ? 250 : 50;
  let totalSpanE = targetCellsX * interval;
  let rawMinE = minE - (totalSpanE - spanE) / 2;
  let eastingPair = pickSnappedOrigin(rawMinE, minE, maxE, totalSpanE, stepE, centerE);
  if (!eastingPair) {
    targetCellsX += 1;
    totalSpanE = targetCellsX * interval;
    rawMinE = minE - (totalSpanE - spanE) / 2;
    eastingPair = pickSnappedOrigin(rawMinE, minE, maxE, totalSpanE, stepE, centerE) || {
      min: Math.floor(minE / stepE) * stepE,
      max: Math.floor(minE / stepE) * stepE + totalSpanE,
    };
  }
  const eastingMin = eastingPair.min;
  const eastingMax = eastingPair.max;

  // 5. Generate Northing grid bounds snapped to fixed 500 ft increments with top headroom for Plan Data Table
  const stepN = interval >= 1000 ? 500 : interval >= 500 ? 250 : 50;
  let totalSpanN = targetCellsY * interval;
  const extraSpanN = totalSpanN - spanN;
  const spaceAboveTarget = extraSpanN >= 360
    ? Math.max(340, Math.min(extraSpanN - 90, extraSpanN * 0.62))
    : extraSpanN * 0.55;
  const spaceBelowTarget = extraSpanN - spaceAboveTarget;
  const rawMinN = minN - spaceBelowTarget;
  const desiredNorthingCenter = rawMinN + totalSpanN / 2;
  let northingPair = pickSnappedOrigin(rawMinN, minN, maxN, totalSpanN, stepN, desiredNorthingCenter);
  if (!northingPair) {
    targetCellsY += 1;
    totalSpanN = targetCellsY * interval;
    const rawFallbackN = minN - (totalSpanN - spanN) * 0.38;
    northingPair = pickSnappedOrigin(rawFallbackN, minN, maxN, totalSpanN, stepN, rawFallbackN + totalSpanN / 2) || {
      min: Math.floor(minN / stepN) * stepN,
      max: Math.floor(minN / stepN) * stepN + totalSpanN,
    };
  }
  const northingMin = northingPair.min;
  const northingMax = northingPair.max;

  const nearestIntersectionE = Math.round(centerE / interval) * interval;
  const nearestIntersectionN = Math.round(centerN / interval) * interval;

  return {
    eastingMin,
    eastingMax,
    northingMin,
    northingMax,
    interval,
    plotExtents: { minE, maxE, minN, maxN },
    plotCenter: { easting: centerE, northing: centerN },
    nearestGridIntersection: { easting: nearestIntersectionE, northing: nearestIntersectionN },
    cellsX: Math.max(1, Math.round((eastingMax - eastingMin) / interval)),
    cellsY: Math.max(1, Math.round((northingMax - northingMin) / interval)),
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
  perimeterFt: number;
} {
  if (beacons.length < 3) {
    return { sqFt: 0, acres: 0, hectares: 0, sqMeters: 0, perimeterFt: 0 };
  }

  let total = 0;
  let perimeterFt = 0;
  const n = beacons.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    total += beacons[i].eastingFt * beacons[j].northingFt;
    total -= beacons[j].eastingFt * beacons[i].northingFt;
    const dx = beacons[j].eastingFt - beacons[i].eastingFt;
    const dy = beacons[j].northingFt - beacons[i].northingFt;
    perimeterFt += Math.hypot(dx, dy);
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
    perimeterFt: Math.round(perimeterFt * 10) / 10,
  };
}

/**
 * Compute Centroid of a 2D parcel polygon in survey feet coordinates
 */
export function computePolygonCentroid(beacons: { eastingFt: number; northingFt: number }[]): {
  eastingFt: number;
  northingFt: number;
} {
  if (beacons.length === 0) return { eastingFt: 0, northingFt: 0 };
  if (beacons.length === 1) return { eastingFt: beacons[0].eastingFt, northingFt: beacons[0].northingFt };
  if (beacons.length === 2) {
    return {
      eastingFt: (beacons[0].eastingFt + beacons[1].eastingFt) / 2,
      northingFt: (beacons[0].northingFt + beacons[1].northingFt) / 2,
    };
  }

  let signedArea = 0;
  let cx = 0;
  let cy = 0;
  const n = beacons.length;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const factor = beacons[i].eastingFt * beacons[j].northingFt - beacons[j].eastingFt * beacons[i].northingFt;
    signedArea += factor;
    cx += (beacons[i].eastingFt + beacons[j].eastingFt) * factor;
    cy += (beacons[i].northingFt + beacons[j].northingFt) * factor;
  }

  signedArea *= 0.5;
  if (Math.abs(signedArea) < 1e-6) {
    const sumE = beacons.reduce((acc, b) => acc + b.eastingFt, 0);
    const sumN = beacons.reduce((acc, b) => acc + b.northingFt, 0);
    return { eastingFt: sumE / n, northingFt: sumN / n };
  }

  cx /= (6 * signedArea);
  cy /= (6 * signedArea);
  return { eastingFt: cx, northingFt: cy };
}

/**
 * Standard ray-casting Point-in-Polygon test
 */
export function isPointInPolygon(
  pt: { eastingFt: number; northingFt: number },
  poly: { eastingFt: number; northingFt: number }[]
): boolean {
  let inside = false;
  const n = poly.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = poly[i].eastingFt;
    const yi = poly[i].northingFt;
    const xj = poly[j].eastingFt;
    const yj = poly[j].northingFt;
    const intersect = ((yi > pt.northingFt) !== (yj > pt.northingFt)) &&
      (pt.eastingFt < ((xj - xi) * (pt.northingFt - yi)) / (yj - yi + 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Compute Road Geometry using vector mathematics:
 * 1. Base Line: From beacon A to beacon B along parcel boundary
 * 2. Perpendicular Vector: 90 deg rotation from edge vector
 * 3. Centroid Detection: Uses parcel centroid & ray test to identify inner vs outer normal
 * 4. Offset Line: Parallel line at widthFt, same length as edge
 * 5. Road Polygon: 4-corner polygon [A, B, B', A']
 */
export function computeRoadGeometry(
  road: RoadReservation,
  allBeacons: BeaconEntry[]
): ComputedRoadGeometry | null {
  const fromB = allBeacons.find((b) => b.id === road.fromBeaconId || b.name === road.fromBeaconId);
  const toB = allBeacons.find((b) => b.id === road.toBeaconId || b.name === road.toBeaconId);
  if (!fromB || !toB) return null;

  const e1 = fromB.eastingFt;
  const n1 = fromB.northingFt;
  const e2 = toB.eastingFt;
  const n2 = toB.northingFt;

  const dE = e2 - e1;
  const dN = n2 - n1;
  const lengthFt = Math.hypot(dE, dN);
  if (lengthFt < 1e-5) return null;

  // Unit vector along edge
  const uE = dE / lengthFt;
  const uN = dN / lengthFt;

  // Two candidate perpendicular normal unit vectors
  // Normal 1: 90 deg CCW (-uN, uE)
  // Normal 2: 90 deg CW (uN, -uE)
  const norm1 = { e: -uN, n: uE };
  const norm2 = { e: uN, n: -uE };

  // Centroid & Inner detection
  const centroid = computePolygonCentroid(allBeacons);
  const midE = (e1 + e2) / 2;
  const midN = (n1 + n2) / 2;

  // Vector from midpoint to centroid
  const toCentroidE = centroid.eastingFt - midE;
  const toCentroidN = centroid.northingFt - midN;
  const dot1 = norm1.e * toCentroidE + norm1.n * toCentroidN;

  // Ray-test small test point inside polygon
  const testDist = Math.min(1.0, Math.max(0.1, road.widthFt * 0.1));
  const testE1 = midE + norm1.e * testDist;
  const testN1 = midN + norm1.n * testDist;
  const testE2 = midE + norm2.e * testDist;
  const testN2 = midN + norm2.n * testDist;

  let innerNorm = norm1;
  if (allBeacons.length >= 3) {
    const in1 = isPointInPolygon({ eastingFt: testE1, northingFt: testN1 }, allBeacons);
    const in2 = isPointInPolygon({ eastingFt: testE2, northingFt: testN2 }, allBeacons);
    if (in1 && !in2) {
      innerNorm = norm1;
    } else if (in2 && !in1) {
      innerNorm = norm2;
    } else {
      innerNorm = dot1 >= 0 ? norm1 : norm2;
    }
  } else {
    innerNorm = dot1 >= 0 ? norm1 : norm2;
  }

  const outerNorm = { e: -innerNorm.e, n: -innerNorm.n };
  const chosenNorm = road.side === 'inner' ? innerNorm : outerNorm;

  // Offset vector
  const offE = chosenNorm.e * road.widthFt;
  const offN = chosenNorm.n * road.widthFt;

  // 4 Polygon Corners: A -> B -> B' -> A'
  const A = { eastingFt: e1, northingFt: n1 };
  const B = { eastingFt: e2, northingFt: n2 };
  const Aprime = { eastingFt: e1 + offE, northingFt: n1 + offN };
  const Bprime = { eastingFt: e2 + offE, northingFt: n2 + offN };

  // Centerline: midpoint of reservation
  const centerA = { eastingFt: e1 + offE * 0.5, northingFt: n1 + offN * 0.5 };
  const centerB = { eastingFt: e2 + offE * 0.5, northingFt: n2 + offN * 0.5 };

  // Extended Offset line & Centerline calculations (v3.2.3 Road Extensions)
  const extStart = road.extendStartFt !== undefined ? Math.max(0, road.extendStartFt) : Math.max(0, road.extensionFt || 0);
  const extEnd = road.extendEndFt !== undefined ? Math.max(0, road.extendEndFt) : Math.max(0, road.extensionFt || 0);
  const isExtended = extStart > 0 || extEnd > 0;

  // Extend start backward along unit vector (away from end):
  const extAprime = {
    eastingFt: Aprime.eastingFt - extStart * uE,
    northingFt: Aprime.northingFt - extStart * uN,
  };
  // Extend end forward along unit vector (away from start):
  const extBprime = {
    eastingFt: Bprime.eastingFt + extEnd * uE,
    northingFt: Bprime.northingFt + extEnd * uN,
  };

  const extCenterA = {
    eastingFt: centerA.eastingFt - extStart * uE,
    northingFt: centerA.northingFt - extStart * uN,
  };
  const extCenterB = {
    eastingFt: centerB.eastingFt + extEnd * uE,
    northingFt: centerB.northingFt + extEnd * uN,
  };

  const effectiveLabel = getEffectiveRoadLabel(road);

  // Bearing calculation
  const bearingInfo = calculateBearingAndDistance(e1, n1, e2, n2);

  // Area: Length * Width (deeded reservation area along parcel edge)
  const sqFt = Math.round(lengthFt * road.widthFt * 100) / 100;
  const acres = Math.round((sqFt / 43560) * 1000) / 1000;
  const hectares = Math.round(acres * 0.404685642 * 1000) / 1000;

  return {
    road,
    fromBeacon: fromB,
    toBeacon: toB,
    lengthFt: Math.round(lengthFt * 10) / 10,
    bearingDeg: bearingInfo.bearingDeg,
    bearingMin: bearingInfo.bearingMin,
    bearingSec: bearingInfo.bearingSec,
    bearingFormatted: bearingInfo.bearingFormatted,
    widthFt: road.widthFt,
    side: road.side,
    sqFt,
    acres,
    hectares,
    polygonCoords: [A, B, Bprime, Aprime],
    offsetLine: {
      start: Aprime,
      end: Bprime,
      extendedStart: extAprime,
      extendedEnd: extBprime,
    },
    centerline: {
      start: centerA,
      end: centerB,
      extendedStart: extCenterA,
      extendedEnd: extCenterB,
    },
    extendStartFt: extStart,
    extendEndFt: extEnd,
    isExtended,
    effectiveLabel,
  };
}

/**
 * Compute all active road geometries for the plan
 */
export function computeAllRoadGeometries(
  roads: RoadReservation[] = [],
  beacons: BeaconEntry[] = []
): ComputedRoadGeometry[] {
  if (!roads || roads.length === 0 || !beacons || beacons.length < 2) return [];
  const results: ComputedRoadGeometry[] = [];
  for (const r of roads) {
    const geom = computeRoadGeometry(r, beacons);
    if (geom) {
      results.push(geom);
    }
  }
  return results;
}

/**
 * Compute Gross, Road, and Net Area breakdown:
 * - Gross Area: Original parcel polygon area
 * - Road Area: Sum of road reservations
 * - Net Area: Gross Area - Inner Road Reservations
 */
export function computeRoadAreaBreakdown(
  beacons: BeaconEntry[] = [],
  roads: RoadReservation[] = []
): RoadAreaBreakdown {
  const gross = calculateParcelArea(beacons);
  let innerRoadSqFt = 0;
  let outerRoadSqFt = 0;

  if (roads && roads.length > 0) {
    roads.forEach((r) => {
      const geom = computeRoadGeometry(r, beacons);
      if (geom) {
        if (r.side === 'inner') {
          innerRoadSqFt += geom.sqFt;
        } else {
          outerRoadSqFt += geom.sqFt;
        }
      }
    });
  }

  const totalRoadSqFt = innerRoadSqFt + outerRoadSqFt;
  const netSqFt = Math.max(0, gross.sqFt - innerRoadSqFt);

  const innerRoadAcres = Math.round((innerRoadSqFt / 43560) * 1000) / 1000;
  const outerRoadAcres = Math.round((outerRoadSqFt / 43560) * 1000) / 1000;
  const totalRoadAcres = Math.round((totalRoadSqFt / 43560) * 1000) / 1000;
  const netAcres = Math.round((netSqFt / 43560) * 1000) / 1000;

  return {
    grossSqFt: gross.sqFt,
    grossAcres: gross.acres,
    grossHectares: gross.hectares,
    roadSqFt: Math.round(totalRoadSqFt * 100) / 100,
    roadAcres: totalRoadAcres,
    roadHectares: Math.round(totalRoadAcres * 0.404685642 * 1000) / 1000,
    netSqFt: Math.round(netSqFt * 100) / 100,
    netAcres,
    netHectares: Math.round(netAcres * 0.404685642 * 1000) / 1000,
    innerRoadSqFt: Math.round(innerRoadSqFt * 100) / 100,
    innerRoadAcres,
    outerRoadSqFt: Math.round(outerRoadSqFt * 100) / 100,
    outerRoadAcres,
  };
}

/**
 * Given a set of parcel points, compute the ideal standard 4-grid intersection box.
 * Standard intervals: 1000 ft (Primary) or 500 ft (Intermediate).
 * The plot will be accurately centered inside the square formed by the 4 intersecting grid lines (v3.1.5).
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
  const res = computeGridBoundsForPaperAndScale(beacons, 'A4', 2500, interval);
  return {
    eastingMin: res.eastingMin,
    eastingMax: res.eastingMax,
    northingMin: res.northingMin,
    northingMax: res.northingMax,
    interval: res.interval,
  };
}

/**
 * Builds the Row 1 tie-line entry connecting a control station to the first plot corner beacon.
 */
export function buildControlTieLine(
  controlPoint: SurveyControlPoint,
  firstBeacon: BeaconEntry,
  existingCustomValues?: Record<string, string>
): TieLineEntry {
  const { bearingDeg, bearingMin, bearingSec, distanceFt } = calculateBearingAndDistance(
    controlPoint.eastingFt,
    controlPoint.northingFt,
    firstBeacon.eastingFt,
    firstBeacon.northingFt
  );
  return {
    id: 'tie_1',
    beaconFrom: controlPoint.name || 'Control Station',
    northingX: controlPoint.northingFt,
    eastingY: controlPoint.eastingFt,
    bearingDeg,
    bearingMin,
    bearingSec,
    distanceFt,
    beaconTo: firstBeacon.name,
    ...(existingCustomValues ? { customValues: existingCustomValues } : {}),
  };
}

/**
 * Generate boundary schedule data rows from beacons
 */
export function generateBoundarySchedule(
  beacons: BeaconEntry[],
  controlPoint?: SurveyControlPoint | null,
  includeControlTie?: boolean
): CadastralBoundaryScheduleRow[] {
  if (beacons.length < 2) return [];

  const rows: CadastralBoundaryScheduleRow[] = [];

  // If control point tie line is requested and control point coordinates exist, prepend tie row
  if (includeControlTie && controlPoint && beacons.length > 0) {
    const firstBeacon = beacons[0];
    const { bearingDeg, bearingMin, bearingSec, distanceFt } = calculateBearingAndDistance(
      controlPoint.eastingFt,
      controlPoint.northingFt,
      firstBeacon.eastingFt,
      firstBeacon.northingFt
    );
    rows.push({
      beaconFrom: controlPoint.name,
      northingX: controlPoint.northingFt,
      eastingY: controlPoint.eastingFt,
      bearingDeg,
      bearingMin,
      bearingSec,
      distanceFt,
      beaconTo: firstBeacon.name,
    });
  }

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

export interface CadastralCanvasLayout {
  mapBoxWidth: number;
  mapBoxHeight: number;
  gridLeft: number;
  gridTop: number;
  gridRight: number;
  gridBottom: number;
  gridInnerWidth: number;
  gridInnerHeight: number;
  gridCellSize: number;
  pxPerFoot: number;
  toSvgX: (eastingFt: number) => number;
  toSvgY: (northingFt: number) => number;
  fromSvgX: (svgX: number) => number;
  fromSvgY: (svgY: number) => number;
}

/**
 * Compute square grid layout and isotropic coordinate conversion functions.
 * Ensures that 1 foot in Easting equals 1 foot in Northing, maintaining a perfectly
 * square grid across all paper sizes A4 through A0 and during layout translations.
 */
export function computeCadastralCanvasLayout(
  config: CadastralPlanConfig,
  gridInfo: GridLinesResult,
  mapBoxWidth = 640,
  mapBoxHeight = 600
): CadastralCanvasLayout {
  const paper = config.paperSize || 'A4';
  const scaleFactor = getPaperScaleRatio(paper);

  const layoutShiftX = (config.layoutShiftX || 0) * scaleFactor;
  const layoutShiftY = (config.layoutShiftY || 0) * scaleFactor;

  // In v3.3.3: Plan Data Table sits within the two grid lines at the top of the grid (matching DXF export).
  // The grid neatline is framed symmetrically with clear margins for grid labels.
  const baseMarginTop = (config.gridMarginTop !== undefined ? config.gridMarginTop : 45) * scaleFactor;
  const baseMarginBottom = (config.gridMarginBottom !== undefined ? config.gridMarginBottom : 40) * scaleFactor;
  const baseMarginLeft = (config.gridMarginLeft !== undefined ? config.gridMarginLeft : 60) * scaleFactor;
  const baseMarginRight = (config.gridMarginRight !== undefined ? config.gridMarginRight : 60) * scaleFactor;

  const availW = Math.max(100 * scaleFactor, mapBoxWidth - baseMarginLeft - baseMarginRight);
  const availH = Math.max(100 * scaleFactor, mapBoxHeight - baseMarginTop - baseMarginBottom);

  const totalCellsX = Math.max(1, gridInfo.totalCellsX);
  const totalCellsY = Math.max(1, gridInfo.totalCellsY);

  // Adjust grid-to-border framing when user customizes layoutLengthFt / layoutWidthFt in Settings
  const isLandscape = config.orientation === 'landscape';
  const autoLayout = getLayoutDimensionsForGrid(paper, totalCellsX, totalCellsY, config.orientation || 'portrait');
  const effLength = config.layoutLengthFt && config.layoutLengthFt > 0 ? config.layoutLengthFt : autoLayout.layoutLengthFt;
  const effWidth = config.layoutWidthFt && config.layoutWidthFt > 0 ? config.layoutWidthFt : autoLayout.layoutWidthFt;
  const effSheetW = isLandscape ? effLength : effWidth;
  const effSheetH = isLandscape ? effWidth : effLength;
  const autoSheetW = isLandscape ? autoLayout.layoutLengthFt : autoLayout.layoutWidthFt;
  const autoSheetH = isLandscape ? autoLayout.layoutWidthFt : autoLayout.layoutLengthFt;
  const ratioW = effSheetW / Math.max(1, autoSheetW);
  const ratioH = effSheetH / Math.max(1, autoSheetH);
  const layoutFitFactor = Math.min(1.15, Math.max(0.4, 1 / Math.max(ratioW, ratioH)));

  // Strictly isotropic square grid sizing: each cell is identical in width and height
  const gridCellSize = Math.min(availW / totalCellsX, availH / totalCellsY) * layoutFitFactor;
  const gridInnerWidth = totalCellsX * gridCellSize;
  const gridInnerHeight = totalCellsY * gridCellSize;

  // Center the square grid box in available margin space, then apply layout shift
  const gridLeft = baseMarginLeft + (availW - gridInnerWidth) / 2 + layoutShiftX;
  const gridTop = baseMarginTop + (availH - gridInnerHeight) / 2 + layoutShiftY;
  const gridRight = gridLeft + gridInnerWidth;
  const gridBottom = gridTop + gridInnerHeight;

  const eMin = gridInfo.gridEastingMin;
  const eMax = gridInfo.gridEastingMax;
  const nMin = gridInfo.gridNorthingMin;
  const nMax = gridInfo.gridNorthingMax;

  const spanE = eMax - eMin || 1000;
  const spanN = nMax - nMin || 1000;

  const pxPerFoot = gridInnerWidth / spanE;

  const toSvgX = (eastingFt: number) => {
    return gridLeft + ((eastingFt - eMin) / spanE) * gridInnerWidth;
  };

  const toSvgY = (northingFt: number) => {
    // Northing increases going UP (standard cartographic Y inversion)
    return gridBottom - ((northingFt - nMin) / spanN) * gridInnerHeight;
  };

  const fromSvgX = (svgX: number) => {
    return eMin + ((svgX - gridLeft) / gridInnerWidth) * spanE;
  };

  const fromSvgY = (svgY: number) => {
    return nMin + ((gridBottom - svgY) / gridInnerHeight) * spanN;
  };

  return {
    mapBoxWidth,
    mapBoxHeight,
    gridLeft,
    gridTop,
    gridRight,
    gridBottom,
    gridInnerWidth,
    gridInnerHeight,
    gridCellSize,
    pxPerFoot,
    toSvgX,
    toSvgY,
    fromSvgX,
    fromSvgY,
  };
}

export interface SnapTarget {
  type:
    | 'grid_intersection'
    | 'corner'
    | 'midpoint'
    | 'grid_line'
    | 'layout_corner'
    | 'layout_edge'
    | 'neatline'
    | 'table'
    | 'road'
    | 'object';
  eastingFt: number;
  northingFt: number;
  svgX: number;
  svgY: number;
  label: string;
  name: string;
  distancePx: number;
  beaconId?: string;
  paperXmm?: number;
  paperYmm?: number;
}

export interface SnapSettings {
  enabled: boolean;
  snapToGridIntersections: boolean;
  snapToCorners: boolean;
  snapToMidpoints: boolean;
  snapToGridLines: boolean;
  snapToLayoutObjects?: boolean;
  tolerance: number; // in screen SVG pixels
}

export const DEFAULT_SNAP_SETTINGS: SnapSettings = {
  enabled: true,
  snapToGridIntersections: true,
  snapToCorners: true,
  snapToMidpoints: true,
  snapToGridLines: true,
  snapToLayoutObjects: true,
  tolerance: 18,
};

/**
 * Finds the nearest magnetic snap target for the cursor on the cadastral canvas.
 */
export function findNearestSnapTarget(
  svgX: number,
  svgY: number,
  config: CadastralPlanConfig,
  gridInfo: GridLinesResult,
  layout: CadastralCanvasLayout,
  settings: SnapSettings = DEFAULT_SNAP_SETTINGS
): SnapTarget | null {
  if (!settings.enabled) return null;

  const candidates: SnapTarget[] = [];
  const { toSvgX, toSvgY, fromSvgX, fromSvgY, gridLeft, gridRight, gridTop, gridBottom, gridInnerWidth, gridInnerHeight } = layout;
  const tol = settings.tolerance;
  const snapLayout = settings.snapToLayoutObjects ?? true;

  // 1. Snap to Grid Intersections (Crosshairs)
  if (settings.snapToGridIntersections && gridInfo.crosshairs) {
    for (const ch of gridInfo.crosshairs) {
      const cx = toSvgX(ch.easting);
      const cy = toSvgY(ch.northing);
      const dist = Math.hypot(svgX - cx, svgY - cy);
      if (dist <= tol) {
        candidates.push({
          type: 'grid_intersection',
          eastingFt: ch.easting,
          northingFt: ch.northing,
          svgX: cx,
          svgY: cy,
          label: `Grid (${ch.easting.toLocaleString()} E, ${ch.northing.toLocaleString()} N)`,
          name: `Grid Intersection`,
          distancePx: dist,
        });
      }
    }
  }

  // 2. Snap to Plot Corner Beacons / Nodes
  if (settings.snapToCorners && config.beacons) {
    for (const b of config.beacons) {
      const bx = toSvgX(b.eastingFt);
      const by = toSvgY(b.northingFt);
      const dist = Math.hypot(svgX - bx, svgY - by);
      if (dist <= tol) {
        candidates.push({
          type: 'corner',
          eastingFt: b.eastingFt,
          northingFt: b.northingFt,
          svgX: bx,
          svgY: by,
          label: `Plot Corner ${b.name} (${b.eastingFt.toFixed(2)} E, ${b.northingFt.toFixed(2)} N)`,
          name: b.name,
          distancePx: dist,
          beaconId: b.id,
        });
      }
    }
  }

  // 3. Snap to Boundary Segment Midpoints
  if (settings.snapToMidpoints && config.beacons && config.beacons.length >= 2) {
    const count = config.beacons.length;
    for (let i = 0; i < count; i++) {
      const b1 = config.beacons[i];
      const b2 = config.beacons[(i + 1) % count];
      const midE = (b1.eastingFt + b2.eastingFt) / 2;
      const midN = (b1.northingFt + b2.northingFt) / 2;
      const mx = toSvgX(midE);
      const my = toSvgY(midN);
      const dist = Math.hypot(svgX - mx, svgY - my);
      if (dist <= tol) {
        const segDist = Math.hypot(b2.eastingFt - b1.eastingFt, b2.northingFt - b1.northingFt);
        candidates.push({
          type: 'midpoint',
          eastingFt: midE,
          northingFt: midN,
          svgX: mx,
          svgY: my,
          label: `Midpoint (${b1.name} → ${b2.name}, Length: ${segDist.toFixed(1)} ft)`,
          name: `Midpoint ${b1.name}-${b2.name}`,
          distancePx: dist,
        });
      }
    }
  }

  // 4. Snap to Grid Lines (along Easting / Northing lines)
  if (settings.snapToGridLines && gridInfo.eastings && gridInfo.northings) {
    // Vertical grid lines
    if (svgY >= gridTop - 5 && svgY <= gridBottom + 5) {
      for (const e of gridInfo.eastings) {
        const lineX = toSvgX(e);
        const dist = Math.abs(svgX - lineX);
        if (dist <= tol * 0.75) {
          const clampedY = Math.min(Math.max(svgY, gridTop), gridBottom);
          const northingFt = layout.fromSvgY(clampedY);
          candidates.push({
            type: 'grid_line',
            eastingFt: e,
            northingFt: Math.round(northingFt * 10) / 10,
            svgX: lineX,
            svgY: clampedY,
            label: `Grid Easting ${e.toLocaleString()} ft`,
            name: `Grid Line E=${e}`,
            distancePx: dist + 2,
          });
        }
      }
    }

    // Horizontal grid lines
    if (svgX >= gridLeft - 5 && svgX <= gridRight + 5) {
      for (const n of gridInfo.northings) {
        const lineY = toSvgY(n);
        const dist = Math.abs(svgY - lineY);
        if (dist <= tol * 0.75) {
          const clampedX = Math.min(Math.max(svgX, gridLeft), gridRight);
          const eastingFt = layout.fromSvgX(clampedX);
          candidates.push({
            type: 'grid_line',
            eastingFt: Math.round(eastingFt * 10) / 10,
            northingFt: n,
            svgX: clampedX,
            svgY: lineY,
            label: `Grid Northing ${n.toLocaleString()} ft`,
            name: `Grid Line N=${n}`,
            distancePx: dist + 2,
          });
        }
      }
    }
  }

  // 5. Snap to Layout Objects (Sheet Borders, Neatlines, Table, North Arrow, Roads, Tie Lines)
  if (snapLayout) {
    // A. Grid Neatline Corners
    const neatlineCorners = [
      { x: gridLeft, y: gridTop, label: 'Neatline Top-Left Corner' },
      { x: gridRight, y: gridTop, label: 'Neatline Top-Right Corner' },
      { x: gridLeft, y: gridBottom, label: 'Neatline Bottom-Left Corner' },
      { x: gridRight, y: gridBottom, label: 'Neatline Bottom-Right Corner' },
    ];
    for (const nc of neatlineCorners) {
      const d = Math.hypot(svgX - nc.x, svgY - nc.y);
      if (d <= tol) {
        candidates.push({
          type: 'neatline',
          eastingFt: Math.round(fromSvgX(nc.x) * 10) / 10,
          northingFt: Math.round(fromSvgY(nc.y) * 10) / 10,
          svgX: nc.x,
          svgY: nc.y,
          label: nc.label,
          name: nc.label,
          distancePx: d,
        });
      }
    }

    // B. Grid Neatline Edges (Top, Bottom, Left, Right)
    const neatlineEdges = [
      {
        dist: Math.abs(svgY - gridTop),
        clampX: Math.min(Math.max(svgX, gridLeft), gridRight),
        y: gridTop,
        label: 'Grid Top Neatline',
        valid: svgX >= gridLeft - tol && svgX <= gridRight + tol,
      },
      {
        dist: Math.abs(svgY - gridBottom),
        clampX: Math.min(Math.max(svgX, gridLeft), gridRight),
        y: gridBottom,
        label: 'Grid Bottom Neatline',
        valid: svgX >= gridLeft - tol && svgX <= gridRight + tol,
      },
      {
        dist: Math.abs(svgX - gridLeft),
        x: gridLeft,
        clampY: Math.min(Math.max(svgY, gridTop), gridBottom),
        label: 'Grid Left Neatline',
        valid: svgY >= gridTop - tol && svgY <= gridBottom + tol,
      },
      {
        dist: Math.abs(svgX - gridRight),
        x: gridRight,
        clampY: Math.min(Math.max(svgY, gridTop), gridBottom),
        label: 'Grid Right Neatline',
        valid: svgY >= gridTop - tol && svgY <= gridBottom + tol,
      },
    ];
    for (const ne of neatlineEdges) {
      if (ne.valid && ne.dist <= tol) {
        const sx = 'clampX' in ne ? ne.clampX : ne.x;
        const sy = 'clampY' in ne ? ne.clampY : ne.y;
        candidates.push({
          type: 'neatline',
          eastingFt: Math.round(fromSvgX(sx) * 10) / 10,
          northingFt: Math.round(fromSvgY(sy) * 10) / 10,
          svgX: sx,
          svgY: sy,
          label: ne.label,
          name: ne.label,
          distancePx: ne.dist + 1,
        });
      }
    }

    // C. Plan Data Table Corners & Edges
    const paperSf = getPaperScaleRatio(config.paperSize);
    const tableScale = config.tableCustomScale || 1.0;
    const tableW = config.tableCustomWidth ? Math.round(config.tableCustomWidth) : Math.round(480 * paperSf);
    const tableH = Math.round(180 * paperSf * tableScale);
    const tX = config.tablePosition ? config.tablePosition.x : (layout.gridInnerWidth > 0 ? (gridLeft + gridRight - tableW) / 2 : 20);
    const tY = config.tablePosition ? config.tablePosition.y : Math.round(6 * paperSf);

    const tablePoints = [
      { x: tX, y: tY, label: 'Plan Data Table Top-Left Corner' },
      { x: tX + tableW, y: tY, label: 'Plan Data Table Top-Right Corner' },
      { x: tX, y: tY + tableH, label: 'Plan Data Table Bottom-Left Corner' },
      { x: tX + tableW, y: tY + tableH, label: 'Plan Data Table Bottom-Right Corner' },
      { x: tX + tableW / 2, y: tY, label: 'Plan Data Table Top Edge' },
      { x: tX + tableW / 2, y: tY + tableH, label: 'Plan Data Table Bottom Edge' },
    ];
    for (const tp of tablePoints) {
      const d = Math.hypot(svgX - tp.x, svgY - tp.y);
      if (d <= tol) {
        candidates.push({
          type: 'table',
          eastingFt: Math.round(fromSvgX(tp.x) * 10) / 10,
          northingFt: Math.round(fromSvgY(tp.y) * 10) / 10,
          svgX: tp.x,
          svgY: tp.y,
          label: tp.label,
          name: tp.label,
          distancePx: d,
        });
      }
    }

    // D. North Arrow Position
    const naX = config.northArrowPosition ? config.northArrowPosition.x + 14 * paperSf : gridLeft + 25 * paperSf;
    const naY = config.northArrowPosition ? config.northArrowPosition.y + 25 * paperSf : gridTop + 35 * paperSf;
    const dNa = Math.hypot(svgX - naX, svgY - naY);
    if (dNa <= tol * 1.2) {
      candidates.push({
        type: 'object',
        eastingFt: Math.round(fromSvgX(naX) * 10) / 10,
        northingFt: Math.round(fromSvgY(naY) * 10) / 10,
        svgX: naX,
        svgY: naY,
        label: 'North Arrow Position',
        name: 'North Arrow',
        distancePx: dNa,
      });
    }

    // E. Roads Corridors & Centerlines
    if (config.roads && config.roads.length > 0) {
      for (const r of config.roads) {
        if (r.fromBeaconId && r.toBeaconId) {
          const b1 = config.beacons.find((b) => b.name === r.fromBeaconId || b.id === r.fromBeaconId);
          const b2 = config.beacons.find((b) => b.name === r.toBeaconId || b.id === r.toBeaconId);
          if (b1 && b2) {
            const rx1 = toSvgX(b1.eastingFt);
            const ry1 = toSvgY(b1.northingFt);
            const rx2 = toSvgX(b2.eastingFt);
            const ry2 = toSvgY(b2.northingFt);
            const rMidX = (rx1 + rx2) / 2;
            const rMidY = (ry1 + ry2) / 2;
            const dMid = Math.hypot(svgX - rMidX, svgY - rMidY);
            if (dMid <= tol) {
              candidates.push({
                type: 'road',
                eastingFt: Math.round(((b1.eastingFt + b2.eastingFt) / 2) * 10) / 10,
                northingFt: Math.round(((b1.northingFt + b2.northingFt) / 2) * 10) / 10,
                svgX: rMidX,
                svgY: rMidY,
                label: `Road Center: ${r.name || 'Road'}`,
                name: r.name || 'Road',
                distancePx: dMid,
              });
            }
          }
        }
      }
    }

    // F. Tie Lines & Remote Stations
    if (config.tieLines && config.tieLines.length > 0) {
      for (const tie of config.tieLines) {
        if (typeof tie.eastingY === 'number' && typeof tie.northingX === 'number') {
          const tx = toSvgX(tie.eastingY);
          const ty = toSvgY(tie.northingX);
          const dTie = Math.hypot(svgX - tx, svgY - ty);
          if (dTie <= tol) {
            candidates.push({
              type: 'object',
              eastingFt: tie.eastingY,
              northingFt: tie.northingX,
              svgX: tx,
              svgY: ty,
              label: `Tie Station ${tie.beaconFrom}`,
              name: tie.beaconFrom,
              distancePx: dTie,
            });
          }
        }
      }
    }
  }

  if (candidates.length === 0) return null;

  // Sort by distance (closest wins)
  candidates.sort((a, b) => a.distancePx - b.distancePx);
  return candidates[0];
}

// ---------------------------------------------------------------------------
// DIAGRAM OF SURVEY (NOT DRAWN TO SCALE) LAYOUT ENGINE & CONTROL DETECTION
// ---------------------------------------------------------------------------

export interface DiagramArrowGeometry {
  x: number;
  y: number;
  angleRad: number;
}

export interface DiagramRayGeometry {
  from: { x: number; y: number };
  to: { x: number; y: number };
  targetName: string;
  arrows: DiagramArrowGeometry[];
  bearingFormatted?: string;
  distanceFormatted?: string;
  isClosureRay?: boolean;
}

export interface DiagramPointGeometry {
  id: string;
  name: string;
  x: number;
  y: number;
  labelX: number;
  labelY: number;
  textAnchor: 'start' | 'middle' | 'end';
  northingFt: number;
  eastingFt: number;
  isControl?: boolean;
  isClosure?: boolean;
}

export interface DiagramBoundaryLeg {
  from: DiagramPointGeometry;
  to: DiagramPointGeometry;
  bearingFormatted: string;
  distanceFormatted: string;
  midX: number;
  midY: number;
  angleDeg: number;
}

export interface DiagramOfSurveyLayoutResult {
  width: number;
  height: number;
  controlPoint: DiagramPointGeometry | null;
  closurePoint: DiagramPointGeometry | null;
  plotCorners: DiagramPointGeometry[];
  plotCentroid: { x: number; y: number };
  plotPolygonPath: string;
  rays: DiagramRayGeometry[];
  closureRay: DiagramRayGeometry | null;
  azimuthDegToPlot: number;
  groundDistToPlotFt: number;
  azimuthDegToClosure?: number;
  groundDistToClosureFt?: number;
  effectivePlotScale?: number;
  plotCentroidE?: number;
  plotCentroidN?: number;
  worldToPlotSvg?: (eastingFt: number, northingFt: number) => { x: number; y: number };
  boundaryLegs?: DiagramBoundaryLeg[];
  areaAcres?: number;
  areaHectares?: number;
  areaSqFt?: number;
}

/**
 * Automatically detects Control Point, Closure Point, and Plot Corners from survey points
 */
export function detectControlAndPlotPoints(
  rawPoints: { id?: string; name: string; northingFt?: number; eastingFt?: number; group?: string; lat?: number; lon?: number }[]
): {
  controlPoint: SurveyControlPoint | null;
  closurePoint: SurveyControlPoint | null;
  plotCorners: BeaconEntry[];
} {
  if (!rawPoints || rawPoints.length === 0) {
    return { controlPoint: null, closurePoint: null, plotCorners: [] };
  }

  // Ensure all points have resolved Ghana Grid coordinates
  const points = rawPoints.map((p) => {
    let e = p.eastingFt;
    let n = p.northingFt;
    if ((e === undefined || n === undefined) && p.lat !== undefined && p.lon !== undefined) {
      const g = wgs84ToGhanaGrid(p.lat, p.lon);
      e = g.eastingFt;
      n = g.northingFt;
    }
    return {
      ...p,
      eastingFt: e ?? 0,
      northingFt: n ?? 0,
    };
  });

  // 1. Check explicit group assignments from parser
  const explicitControl = points.find((p) => {
    const g = p.group?.toLowerCase() || '';
    return g.includes('control (base)') || g === 'control point' || (g.includes('control') && !g.includes('closure'));
  });
  const explicitClosure = points.find((p) => p.group?.toLowerCase().includes('closure'));

  if (explicitControl || explicitClosure) {
    const corners = points.filter((p) => p !== explicitControl && p !== explicitClosure);
    return {
      controlPoint: explicitControl ? {
        id: explicitControl.id,
        name: explicitControl.name,
        northingFt: explicitControl.northingFt,
        eastingFt: explicitControl.eastingFt,
        lat: explicitControl.lat,
        lon: explicitControl.lon,
        role: 'control',
      } : null,
      closurePoint: explicitClosure ? {
        id: explicitClosure.id,
        name: explicitClosure.name,
        northingFt: explicitClosure.northingFt,
        eastingFt: explicitClosure.eastingFt,
        lat: explicitClosure.lat,
        lon: explicitClosure.lon,
        role: 'closure',
      } : null,
      plotCorners: corners.map((p, idx) => ({
        id: p.id || `b_${idx + 1}`,
        name: p.name,
        lat: p.lat || 0,
        lon: p.lon || 0,
        eastingFt: p.eastingFt,
        northingFt: p.northingFt,
      })),
    };
  }

  // 2. Spatial analysis: In standard Ghanaian cadastral CSVs,
  // Point 0 is Control Point, Last Point is Closure Point, and middle points form the parcel.
  if (points.length >= 4) {
    const ptFirst = points[0];
    const ptLast = points[points.length - 1];
    const middlePts = points.slice(1, points.length - 1);

    // Compute centroid of middle points
    const midCentroidE = middlePts.reduce((acc, p) => acc + p.eastingFt, 0) / middlePts.length;
    const midCentroidN = middlePts.reduce((acc, p) => acc + p.northingFt, 0) / middlePts.length;

    const distFirstToCluster = Math.hypot(ptFirst.eastingFt - midCentroidE, ptFirst.northingFt - midCentroidN);
    const distLastToCluster = Math.hypot(ptLast.eastingFt - midCentroidE, ptLast.northingFt - midCentroidN);

    // If point 0 or last point is distinctly separated (>1000 ft or > 3x middle span)
    const middleSpan = Math.max(...middlePts.map((p) => Math.hypot(p.eastingFt - midCentroidE, p.northingFt - midCentroidN))) || 100;
    const isFirstRemote = distFirstToCluster > 800 || distFirstToCluster > middleSpan * 2.5;
    const isLastRemote = distLastToCluster > 800 || distLastToCluster > middleSpan * 2.5;

    if (isFirstRemote || isLastRemote) {
      return {
        controlPoint: isFirstRemote ? {
          id: ptFirst.id,
          name: ptFirst.name,
          northingFt: ptFirst.northingFt,
          eastingFt: ptFirst.eastingFt,
          lat: ptFirst.lat,
          lon: ptFirst.lon,
          role: 'control',
        } : null,
        closurePoint: isLastRemote ? {
          id: ptLast.id,
          name: ptLast.name,
          northingFt: ptLast.northingFt,
          eastingFt: ptLast.eastingFt,
          lat: ptLast.lat,
          lon: ptLast.lon,
          role: 'closure',
        } : null,
        plotCorners: middlePts.map((p, idx) => ({
          id: p.id || `b_${idx + 1}`,
          name: p.name,
          lat: p.lat || 0,
          lon: p.lon || 0,
          eastingFt: p.eastingFt,
          northingFt: p.northingFt,
        })),
      };
    }
  }

  // Fallback: all points are plot corners
  return {
    controlPoint: null,
    closurePoint: null,
    plotCorners: points.map((p, idx) => ({
      id: p.id || `b_${idx + 1}`,
      name: p.name,
      lat: p.lat || 0,
      lon: p.lon || 0,
      eastingFt: p.eastingFt,
      northingFt: p.northingFt,
    })),
  };
}

/**
 * Checks if a beacon label or station name represents a geodetic control station or reference pillar.
 * Robust against variations with slashes, spaces, hyphens, and standard Ghanaian Survey prefixes.
 */
export function isControlStationName(name?: string, config?: CadastralPlanConfig): boolean {
  if (!name) return false;
  const clean = name.trim().toUpperCase().replace(/[\s\/\-_.]+/g, '');
  if (!clean) return false;

  // Check matching against configured control station
  if (config?.controlPoint?.name) {
    const cpClean = config.controlPoint.name.trim().toUpperCase().replace(/[\s\/\-_.]+/g, '');
    if (clean === cpClean || clean.includes(cpClean) || cpClean.includes(clean)) return true;
  }
  // Check matching against configured closure station
  if (config?.closurePoint?.name) {
    const clClean = config.closurePoint.name.trim().toUpperCase().replace(/[\s\/\-_.]+/g, '');
    if (clean === clClean || clean.includes(clClean) || clClean.includes(clean)) return true;
  }
  // Check matching against configured tie lines (beaconFrom is the control pillar)
  if (config?.tieLines) {
    for (const tl of config.tieLines) {
      if (tl.beaconFrom) {
        const tlClean = tl.beaconFrom.trim().toUpperCase().replace(/[\s\/\-_.]+/g, '');
        if (clean === tlClean || clean.includes(tlClean) || tlClean.includes(clean)) return true;
      }
    }
  }

  // Common Ghanaian geodetic survey control pillar patterns:
  // e.g. SGGA J799/14/4, SGGA J799 14 4, SGS 2600, CP-01, PBN 12, GCS 400
  const rawUpper = name.trim().toUpperCase();
  if (/^SGGA\s*J/i.test(rawUpper)) return true;
  if (/^SGS\s*[0-9]/i.test(rawUpper)) return true;
  if (/^CP[\s\-_0-9]/i.test(rawUpper)) return true;
  if (/^PBN[\s\-_0-9]/i.test(rawUpper)) return true;
  if (/^GCS[\s\-_0-9]/i.test(rawUpper)) return true;
  if (/CONTROL|CLOSURE|PILLAR|BASE\s*STATION/i.test(rawUpper)) return true;

  return false;
}

/**
 * Computes exact cartographic layout for the cadastral "Diagram of Survey (Not Drawn to Scale)".
 * Orientates the control station, closure station, plot polygon, and radiation rays
 * matching the true ground bearings while ensuring optimal visual clarity on the sheet.
 */
export function computeDiagramOfSurveyLayout(params: {
  controlPoint?: SurveyControlPoint | null;
  closurePoint?: SurveyControlPoint | null;
  beacons: BeaconEntry[];
  width: number;
  height: number;
  scaleMultiplier?: number;
  plotOffsetX?: number;
  plotOffsetY?: number;
  controlOffsetX?: number;
  controlOffsetY?: number;
  closureOffsetX?: number;
  closureOffsetY?: number;
  controlLabelOffsetX?: number;
  controlLabelOffsetY?: number;
  closureLabelOffsetX?: number;
  closureLabelOffsetY?: number;
  cornerLabelOffsets?: Record<string, { x: number; y: number }>;
  roads?: RoadReservation[];
}): DiagramOfSurveyLayoutResult {
  const { beacons, width, height, roads } = params;
  const scaleMul = Math.max(0.4, Math.min(3.0, params.scaleMultiplier || 1.0));
  const nudgeX = params.plotOffsetX || 0;
  const nudgeY = params.plotOffsetY || 0;

  // Safe sheet margins
  const padX = Math.round(width * 0.08);
  const padY = Math.round(height * 0.06);
  const titleHeadroom = 48;
  const labelFootroom = 36;
  const usableW = Math.max(100, width - 2 * padX);
  const usableH = Math.max(100, height - 2 * padY - titleHeadroom - labelFootroom);

  // 1. Calculate Plot Centroid & Plot Ground Geometry
  const n = beacons.length;
  const sumE = beacons.reduce((acc, b) => acc + b.eastingFt, 0);
  const sumN = beacons.reduce((acc, b) => acc + b.northingFt, 0);
  const plotCentroidE = n > 0 ? sumE / n : 0;
  const plotCentroidN = n > 0 ? sumN / n : 0;

  // Auto-establish field control station if none provided
  const controlPoint: SurveyControlPoint = params.controlPoint || {
    name: 'SGC.101/26/1',
    eastingFt: Math.round((plotCentroidE - 950) * 100) / 100,
    northingFt: Math.round((plotCentroidN - 950) * 100) / 100,
    role: 'control',
  };

  const closurePoint: SurveyControlPoint | null = params.closurePoint !== undefined
    ? params.closurePoint
    : {
        name: 'SGC.101/26/2',
        eastingFt: Math.round((plotCentroidE - 950) * 100) / 100,
        northingFt: Math.round((plotCentroidN - 1650) * 100) / 100,
        role: 'closure',
      };

  const dE_plot = plotCentroidE - controlPoint.eastingFt;
  const dN_plot = plotCentroidN - controlPoint.northingFt;
  const groundDistToPlotFt = Math.hypot(dE_plot, dN_plot);
  const radToPlot = Math.atan2(dE_plot, dN_plot); // 0 = North, pi/2 = East
  const azimuthDegToPlot = ((radToPlot * 180 / Math.PI) + 360) % 360;

  // 2. Closure Point Ground Geometry
  let radToClosure = 0;
  let groundDistToClosureFt = 0;
  let azimuthDegToClosure: number | undefined;

  if (closurePoint) {
    const dE_close = closurePoint.eastingFt - controlPoint.eastingFt;
    const dN_close = closurePoint.northingFt - controlPoint.northingFt;
    groundDistToClosureFt = Math.hypot(dE_close, dN_close);
    radToClosure = Math.atan2(dE_close, dN_close);
    azimuthDegToClosure = ((radToClosure * 180 / Math.PI) + 360) % 360;
  }

  // 3. True Plot Shape Scaling
  let minRelE = 0, maxRelE = 0, minRelN = 0, maxRelN = 0;
  if (n > 0) {
    const relEs = beacons.map((b) => b.eastingFt - plotCentroidE);
    const relNs = beacons.map((b) => b.northingFt - plotCentroidN);
    minRelE = Math.min(...relEs);
    maxRelE = Math.max(...relEs);
    minRelN = Math.min(...relNs);
    maxRelN = Math.max(...relNs);
  }
  const plotSpanFt = Math.max(10, maxRelE - minRelE, maxRelN - minRelN);
  const targetPlotPx = Math.min(usableW, usableH) * 0.22 * scaleMul;
  const plotScale = targetPlotPx / plotSpanFt;

  const localPlotVertices = beacons.map((b) => ({
    beacon: b,
    dx: (b.eastingFt - plotCentroidE) * plotScale,
    dy: -(b.northingFt - plotCentroidN) * plotScale, // SVG Y is inverted
  }));

  // 4. Directional Offsets from Control Station (at relative (0,0))
  // In the diagram, the plot is placed in the direction of radToPlot
  const basePlotDist = Math.min(usableW, usableH) * 0.44;
  const relPlotX = basePlotDist * Math.sin(radToPlot) + nudgeX;
  const relPlotY = -basePlotDist * Math.cos(radToPlot) + nudgeY;

  // Closure offset from control station
  const baseCloseDist = Math.min(usableW, usableH) * 0.22;
  const relCloseX = closurePoint ? baseCloseDist * Math.sin(radToClosure) : 0;
  const relCloseY = closurePoint ? -baseCloseDist * Math.cos(radToClosure) : 0;

  // 5. Compute Bounding Box of all elements relative to control (0,0)
  const relPoints: { x: number; y: number }[] = [
    { x: 0, y: 0 }, // Control point
  ];
  if (closurePoint) {
    relPoints.push({ x: relCloseX, y: relCloseY });
  }
  localPlotVertices.forEach((v) => {
    relPoints.push({ x: relPlotX + v.dx, y: relPlotY + v.dy });
  });

  // Include Road Reservations in bounding box so they are never clipped
  if (roads && roads.length > 0 && beacons.length >= 2) {
    try {
      const roadGeoms = computeAllRoadGeometries(roads, beacons);
      roadGeoms.forEach((geom) => {
        const s1Dx = (geom.offsetLine.extendedStart.eastingFt - plotCentroidE) * plotScale;
        const s1Dy = -(geom.offsetLine.extendedStart.northingFt - plotCentroidN) * plotScale;
        const s2Dx = (geom.offsetLine.extendedEnd.eastingFt - plotCentroidE) * plotScale;
        const s2Dy = -(geom.offsetLine.extendedEnd.northingFt - plotCentroidN) * plotScale;
        relPoints.push({ x: relPlotX + s1Dx, y: relPlotY + s1Dy });
        relPoints.push({ x: relPlotX + s2Dx, y: relPlotY + s2Dy });
      });
    } catch {
      // Graceful fallback
    }
  }

  const marginBuf = 45;
  const minX = Math.min(...relPoints.map((p) => p.x)) - marginBuf;
  const maxX = Math.max(...relPoints.map((p) => p.x)) + marginBuf;
  const minY = Math.min(...relPoints.map((p) => p.y)) - marginBuf;
  const maxY = Math.max(...relPoints.map((p) => p.y)) + marginBuf;
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);

  const fitScale = Math.min(1.0, usableW / spanX, usableH / spanY);

  // Scaled relative points
  const sRelPlotX = relPlotX * fitScale;
  const sRelPlotY = relPlotY * fitScale;
  const sRelCloseX = relCloseX * fitScale;
  const sRelCloseY = relCloseY * fitScale;

  const sVertices = localPlotVertices.map((v) => ({
    beacon: v.beacon,
    dx: v.dx * fitScale,
    dy: v.dy * fitScale,
  }));

  const sMinX = (minX + marginBuf) * fitScale;
  const sMaxX = (maxX - marginBuf) * fitScale;
  const sMinY = (minY + marginBuf) * fitScale;
  const sMaxY = (maxY - marginBuf) * fitScale;

  const centerUsableX = width / 2;
  const centerUsableY = padY + titleHeadroom + usableH / 2;

  // Center the bounding box around centerUsable
  const midScaledX = (sMinX + sMaxX) / 2;
  const midScaledY = (sMinY + sMaxY) / 2;

  // Base anchor point before manual offsets
  const baseControlX = Math.round(centerUsableX - midScaledX);
  const baseControlY = Math.round(centerUsableY - midScaledY);

  // Control station is freely movable in any direction without moving the plot!
  const controlX = baseControlX + (params.controlOffsetX || 0);
  const controlY = baseControlY + (params.controlOffsetY || 0);

  // The plot center is fixed to the base diagram anchor + plot offset (control movement never moves the plot)
  const plotCenterX = baseControlX + sRelPlotX;
  const plotCenterY = baseControlY + sRelPlotY;

  // 6. Final Coordinates for Elements
  const controlGeometry: DiagramPointGeometry = {
    id: controlPoint.id || 'control_station',
    name: controlPoint.name,
    x: controlX,
    y: controlY,
    labelX: controlX + 12 + (params.controlLabelOffsetX || 0),
    labelY: controlY + 4 + (params.controlLabelOffsetY || 0),
    textAnchor: 'start',
    northingFt: controlPoint.northingFt,
    eastingFt: controlPoint.eastingFt,
    isControl: true,
  };

  let closureGeometry: DiagramPointGeometry | null = null;
  let closureRay: DiagramRayGeometry | null = null;

  if (closurePoint) {
    const closeX = baseControlX + sRelCloseX + (params.closureOffsetX || 0);
    const closeY = baseControlY + sRelCloseY + (params.closureOffsetY || 0);
    closureGeometry = {
      id: closurePoint.id || 'closure_station',
      name: closurePoint.name,
      x: closeX,
      y: closeY,
      labelX: closeX + 12 + (params.closureLabelOffsetX || 0),
      labelY: closeY + 4 + (params.closureLabelOffsetY || 0),
      textAnchor: 'start',
      northingFt: closurePoint.northingFt,
      eastingFt: closurePoint.eastingFt,
      isClosure: true,
    };

    // Double Arrowhead Ray from Control to Closure
    const dx = closeX - controlX;
    const dy = closeY - controlY;
    const angleRad = Math.atan2(dy, dx);
    const arrow1 = {
      x: controlX + dx * 0.44,
      y: controlY + dy * 0.44,
      angleRad,
    };
    const arrow2 = {
      x: controlX + dx * 0.64,
      y: controlY + dy * 0.64,
      angleRad,
    };

    const leg = calculateBearingAndDistance(
      controlPoint.eastingFt,
      controlPoint.northingFt,
      closurePoint.eastingFt,
      closurePoint.northingFt
    );

    closureRay = {
      from: { x: controlX, y: controlY },
      to: { x: closeX, y: closeY },
      targetName: closurePoint.name,
      arrows: [arrow1, arrow2],
      bearingFormatted: leg.bearingFormatted,
      distanceFormatted: `${leg.distanceFt.toFixed(1)}'`,
      isClosureRay: true,
    };
  }

  // 7. Plot Corner Geometries
  const plotCorners: DiagramPointGeometry[] = sVertices.map((v, idx) => {
    const vx = plotCenterX + v.dx;
    const vy = plotCenterY + v.dy;
    const distFromCenter = Math.hypot(v.dx, v.dy) || 1;
    const dirX = v.dx / distFromCenter;
    const dirY = v.dy / distFromCenter;

    const labelOffset = 15;
    const cOff = params.cornerLabelOffsets?.[v.beacon.id] || { x: 0, y: 0 };
    const labelX = vx + dirX * labelOffset + cOff.x;
    const labelY = vy + dirY * labelOffset + 3 + cOff.y;
    const textAnchor = dirX > 0.2 ? 'start' : dirX < -0.2 ? 'end' : 'middle';

    return {
      id: v.beacon.id || `corner_${idx + 1}`,
      name: v.beacon.name,
      x: vx,
      y: vy,
      labelX,
      labelY,
      textAnchor,
      northingFt: v.beacon.northingFt,
      eastingFt: v.beacon.eastingFt,
    };
  });

  // Plot polygon SVG path
  const plotPolygonPath =
    plotCorners.length > 0
      ? `M ${plotCorners.map((c) => `${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' L ')} Z`
      : '';

  // 8. Rays from Control to EACH Plot Corner
  const rays: DiagramRayGeometry[] = plotCorners.map((corner) => {
    const dx = corner.x - controlX;
    const dy = corner.y - controlY;
    const len = Math.hypot(dx, dy) || 1;
    const angleRad = Math.atan2(dy, dx);

    // Arrowhead located ~28px before the plot corner
    const t = Math.max(0.35, Math.min(0.85, 1.0 - 28 / len));
    const arrow = {
      x: controlX + dx * t,
      y: controlY + dy * t,
      angleRad,
    };

    const leg = calculateBearingAndDistance(
      controlPoint.eastingFt,
      controlPoint.northingFt,
      corner.eastingFt,
      corner.northingFt
    );

    return {
      from: { x: controlX, y: controlY },
      to: { x: corner.x, y: corner.y },
      targetName: corner.name,
      arrows: [arrow],
      bearingFormatted: leg.bearingFormatted,
      distanceFormatted: `${leg.distanceFt.toFixed(1)}'`,
    };
  });

  const effectivePlotScale = plotScale * fitScale;
  const worldToPlotSvg = (eastingFt: number, northingFt: number) => ({
    x: Math.round((plotCenterX + (eastingFt - plotCentroidE) * effectivePlotScale) * 100) / 100,
    y: Math.round((plotCenterY - (northingFt - plotCentroidN) * effectivePlotScale) * 100) / 100,
  });

  // Boundary legs with bearings and distances for traditional survey diagram
  const boundaryLegs: DiagramBoundaryLeg[] = [];
  const numCorners = plotCorners.length;
  if (numCorners >= 2) {
    for (let i = 0; i < numCorners; i++) {
      const c1 = plotCorners[i];
      const c2 = plotCorners[(i + 1) % numCorners];
      const leg = calculateBearingAndDistance(c1.eastingFt, c1.northingFt, c2.eastingFt, c2.northingFt);
      const midX = (c1.x + c2.x) / 2;
      const midY = (c1.y + c2.y) / 2;
      const dx = c2.x - c1.x;
      const dy = c2.y - c1.y;
      let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (angleDeg > 90 || angleDeg < -90) angleDeg += 180;
      boundaryLegs.push({
        from: c1,
        to: c2,
        bearingFormatted: leg.bearingFormatted,
        distanceFormatted: `${leg.distanceFt.toFixed(1)}'`,
        midX,
        midY,
        angleDeg,
      });
    }
  }

  // Calculate parcel area
  let areaSqFt = 0;
  if (beacons.length >= 3) {
    for (let i = 0; i < beacons.length; i++) {
      const cur = beacons[i];
      const next = beacons[(i + 1) % beacons.length];
      areaSqFt += (cur.eastingFt * next.northingFt - next.eastingFt * cur.northingFt);
    }
    areaSqFt = Math.abs(areaSqFt) / 2;
  }
  const areaAcres = Math.round((areaSqFt / 43560) * 1000) / 1000;
  const areaHectares = Math.round(((areaSqFt * 0.092903) / 10000) * 1000) / 1000;

  return {
    width,
    height,
    controlPoint: controlGeometry,
    closurePoint: closureGeometry,
    plotCorners,
    plotCentroid: { x: plotCenterX, y: plotCenterY },
    plotPolygonPath,
    rays,
    closureRay,
    azimuthDegToPlot,
    groundDistToPlotFt,
    azimuthDegToClosure,
    groundDistToClosureFt,
    effectivePlotScale,
    plotCentroidE,
    plotCentroidN,
    worldToPlotSvg,
    boundaryLegs,
    areaAcres,
    areaHectares,
    areaSqFt: Math.round(areaSqFt * 10) / 10,
  };
}

/**
 * Computes an inward offset polygon (cadastral edge line)
 * by moving each polygon segment into the interior of the plot by offsetDistance px.
 */
export function computeInwardOffsetPolygon(
  points: { x: number; y: number }[],
  offsetDistance: number
): { x: number; y: number }[] {
  const n = points.length;
  if (n < 3) return points;

  // 1. Signed area in SVG coordinates (Y downwards)
  let signedArea = 0;
  for (let i = 0; i < n; i++) {
    const cur = points[i];
    const next = points[(i + 1) % n];
    signedArea += cur.x * next.y - next.x * cur.y;
  }
  const isClockwise = signedArea > 0;

  // 2. Unit vectors and inward normals
  const edgeNormals: { nx: number; ny: number; udx: number; udy: number }[] = [];
  for (let i = 0; i < n; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const udx = dx / len;
    const udy = dy / len;
    // In SVG: If CW, inward normal is (-udy, udx)
    // If CCW, inward normal is (udy, -udx)
    const nx = isClockwise ? -udy : udy;
    const ny = isClockwise ? udx : -udx;
    edgeNormals.push({ nx, ny, udx, udy });
  }

  // 3. Offset vertex calculation using adjacent edges bisector
  const offsetPoints: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const prevEdge = edgeNormals[(i - 1 + n) % n];
    const currEdge = edgeNormals[i];

    // Bisector normal pointing inwards
    const bnx = prevEdge.nx + currEdge.nx;
    const bny = prevEdge.ny + currEdge.ny;
    const blen = Math.hypot(bnx, bny) || 1;
    const ubnx = bnx / blen;
    const ubny = bny / blen;

    // Dot product to compute miter length
    const dot = prevEdge.nx * ubnx + prevEdge.ny * ubny;
    const miterScale = Math.min(2.5, Math.max(0.5, dot > 0.05 ? 1 / dot : 1));

    offsetPoints.push({
      x: points[i].x + offsetDistance * miterScale * ubnx,
      y: points[i].y + offsetDistance * miterScale * ubny,
    });
  }

  return offsetPoints;
}

/**
 * Extracts the regional number / prefix from a survey beacon label.
 * e.g. "SGGA B1258/26/1" -> "SGGA B1258/26"
 * e.g. "SGGA.C3335/26/2" -> "SGGA.C3335/26"
 * e.g. "SGGA G4250/24/3" -> "SGGA G4250/24"
 */
export function extractRegionalNumber(name: string): string {
  if (!name || !name.trim()) return 'SGGA B1258/26';
  const trimmed = name.trim();
  const slashIdx = trimmed.lastIndexOf('/');
  if (slashIdx > 0) {
    return trimmed.substring(0, slashIdx).trim();
  }
  const dotIdx = trimmed.lastIndexOf('.');
  if (dotIdx > 0 && /^\d+$/.test(trimmed.substring(dotIdx + 1))) {
    return trimmed.substring(0, dotIdx).trim();
  }
  return trimmed;
}

/**
 * Formats a beacon name using a regional number and a 1-based index
 */
export function formatBeaconWithRegionalNumber(regionalNum: string, index: number): string {
  const clean = (regionalNum || 'SGGA B1258/26').trim();
  return `${clean}/${index + 1}`;
}

