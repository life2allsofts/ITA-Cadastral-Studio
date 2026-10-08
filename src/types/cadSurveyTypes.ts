import { MapPoint, MapLine } from '../types';

export type PaperSize =
  | 'A4_portrait'
  | 'A4_landscape'
  | 'A3_portrait'
  | 'A3_landscape'
  | 'A2_portrait'
  | 'A2_landscape'
  | 'A1_portrait'
  | 'A1_landscape'
  | 'Letter'
  | 'Custom';

export type BeaconSymbology = 'concrete_pillar' | 'iron_pin' | 'boundary_tree' | 'control_station' | 'tbm';

export type CadLineType = 'boundary' | 'traverse' | 'tie_line' | 'offset_setback' | 'centerline' | 'easement' | 'dimension' | 'drawing' | 'sheet_border';

export type CadToolType = 
  | 'select'
  | 'pan'
  | 'move'
  | 'copy'
  | 'rotate'
  | 'trim'
  | 'extend'
  | 'offset'
  | 'split'
  | 'join'
  | 'beacon'
  | 'line'
  | 'polygon'
  | 'measure'
  | 'dimension'
  | 'text'
  | 'layout_frame'
  | 'four_corner';

export type SnapMode = 'none' | 'grid' | 'endpoint' | 'midpoint' | 'intersection' | 'polar_angle' | 'all';

export interface CadBeacon {
  id: string;
  name: string; // e.g. "SGGA.C3335/26/1" or "BP 1"
  prefix?: string; // e.g. "SGGA.C3335/26/"
  number?: number; // e.g. 1
  eastingFt: number;
  northingFt: number;
  elevationM?: number;
  beaconType: BeaconSymbology;
  description?: string;
  isControl?: boolean;
  locked?: boolean;
  lat?: number;
  lon?: number;
  color?: string;
  offsetX?: number;
  offsetY?: number;
}

export interface CadLine {
  id: string;
  name?: string;
  fromBeaconId?: string;
  toBeaconId?: string;
  startEasting: number;
  startNorthing: number;
  endEasting: number;
  endNorthing: number;
  lineType: CadLineType;
  bearingDeg?: number;
  bearingMin?: number;
  bearingSec?: number;
  bearingFormatted?: string;
  distanceFt: number;
  color?: string;
  strokeWidth?: number;
  dashed?: boolean;
  layerId?: string;
  layer?: string;
}

export interface CadParcel {
  id: string;
  name: string;
  beaconIds: string[];
  color: string;
  fillColor?: string;
  areaSqFt: number;
  areaAcres: number;
  areaHectares: number;
  areaPerches: number;
  areaSqM: number;
  description?: string;
  zoning?: string;
  perimeterFt?: number;
}

export interface CadLayoutSheet {
  id: string;
  name: string;
  paperSize: PaperSize;
  widthMm: number;
  heightMm: number;
  scaleRatio: number; // e.g. 2500 for 1:2500
  scaleText: string;
  centerEasting: number;
  centerNorthing: number;
  gridInterval: number; // 500 or 1000 ft
  title: string;
  clientNames: string;
  locality: string;
  district: string;
  region: string;
  regionalSurveyorCode: string;
  surveyorName: string;
  surveyorLicenseNo: string;
  surveyDate: string;
  legendDescription: string;
  referenceMeridian: string;
  colorEdge: string;
  showSchedule: boolean;
  showNorthArrow: boolean;
  showGridTicks: boolean;
  showSignatureBlock: boolean;
  customCornerBox?: {
    eastingMin: number;
    eastingMax: number;
    northingMin: number;
    northingMax: number;
  };
}

export interface CadAnnotation {
  id: string;
  text: string;
  eastingFt: number;
  northingFt: number;
  rotationDeg?: number;
  fontSizePx?: number;
  color?: string;
  fontWeight?: string;
  layer?: string;
}

export interface CadLayer {
  id: string;
  name: string;
  color: string;
  visible: boolean;
  locked: boolean;
}

export interface CogoTraverseStation {
  id: string;
  name: string;
  bearingDeg: number;
  bearingMin: number;
  bearingSec: number;
  distanceFt: number;
  rawEasting: number;
  rawNorthing: number;
  adjustedEasting?: number;
  adjustedNorthing?: number;
  elevationM?: number;
}

export interface TraverseMisclosureResult {
  totalPerimeterFt: number;
  misclosureEastingFt: number;
  misclosureNorthingFt: number;
  linearMisclosureFt: number;
  precisionRatio: number; // e.g. 15420 for 1:15,420
  precisionFormatted: string;
  angularMisclosureSec: number;
  isAcceptable: boolean;
  stations: CogoTraverseStation[];
}

export interface CadProject {
  id: string;
  name: string;
  description?: string;
  client: string;
  locality: string;
  district: string;
  region: string;
  createdDate: string;
  updatedDate: string;
  crs: string; // "EPSG:2136 (Ghana Grid)"
  unit: 'feet' | 'meters';
  beacons: CadBeacon[];
  lines: CadLine[];
  parcels: CadParcel[];
  annotations: CadAnnotation[];
  layers: CadLayer[];
  sheets: CadLayoutSheet[];
  activeSheetId: string;
  autoBeaconPrefix: string;
  nextBeaconNumber: number;
}

export interface TerminalLogEntry {
  id: string;
  timestamp: string;
  type: 'info' | 'cogo' | 'cmd' | 'error' | 'success' | 'warn';
  message: string;
  data?: any;
}
