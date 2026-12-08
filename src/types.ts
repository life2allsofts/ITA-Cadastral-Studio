export type SourceFormat = 'code' | 'csv' | 'kml' | 'geojson' | 'ghana_grid';

export type DrawToolType =
  | 'none'
  | 'point'
  | 'line'
  | 'polygon'
  | 'freehand'
  | 'cadastral_box'
  | 'coord_extract'
  | 'measure_area'
  | 'measure_distance'
  | 'edit_points';

export interface MapPoint {
  id: string;
  name: string;
  lat: number;
  lon: number;
  eastingFt?: number;
  northingFt?: number;
  eastingM?: number;
  northingM?: number;
  group?: string;
  color?: string;
  markerStyle?: 'circle' | 'square' | 'triangle' | 'star' | 'pin';
  details?: Record<string, string | number>;
}

export interface MapLine {
  id: string;
  name: string;
  coordinates: [number, number][]; // [lat, lon]
  strokeColor?: string;
  strokeWidth?: number;
  dashed?: boolean;
  isPolygon?: boolean;
  fillColor?: string;
}

export interface DatasetMetadata {
  figureTitle?: string;
  xlabel?: string;
  ylabel?: string;
  saveFilename?: string;
  sourceCode?: string;
  dpi?: number;
  crsUsed?: string;
  notes?: string;
}

export interface MapDataset {
  id: string;
  title: string;
  description?: string;
  sourceFormat: SourceFormat;
  points: MapPoint[];
  lines: MapLine[];
  metadata: DatasetMetadata;
  createdAt: string;
}

export type AppTheme = 'slate' | 'emerald' | 'amber' | 'dark';

export type BasemapStyle = 'carto-light' | 'carto-dark' | 'osm' | 'satellite' | 'topo';

export type CoordinateDisplayMode = 'wgs84' | 'ghana_grid_ft' | 'ghana_grid_m' | 'both';

export type GridOverlayMode = 'none' | 'geo' | 'ghana_grid' | 'both';

export interface AppSettings {
  theme: AppTheme;
  darkMode: boolean;
  defaultBasemap: BasemapStyle;
  coordDisplayMode: CoordinateDisplayMode;
  autoConnectTransect: boolean;
  showGridOverlay: boolean;
  gridOverlayMode?: GridOverlayMode;
  showGeoGrid?: boolean;
  showGhanaGrid?: boolean;
  showPointLabels: boolean;
  showLabelsPermanent?: boolean;
  showCanvasInspector?: boolean;
  showCanvasLegend?: boolean;
  showCanvasControls?: boolean;
  showNavInspector?: boolean;
  exportDpi: number;
  bearingFormat?: 'DMS' | 'DM';
  distanceDecimals?: number;
  distanceUnit?: 'ft' | 'm' | 'ch';
  areaUnit?: 'acres' | 'sqft' | 'sqm' | 'ha' | 'perches';
}

export interface GhanaGridConversionResult {
  eastingFt: number;
  northingFt: number;
  eastingM: number;
  northingM: number;
  lat: number;
  lon: number;
  zone: string;
  accuracyEstimate: string;
}

export interface ResearchMetadata {
  title: string;
  author: string;
  role: string;
  doi: string;
  zenodoUrl: string;
  githubUrl: string;
  publisher: string;
  year: number;
  epsgCode: string;
  surveyFootConversion: number;
}
