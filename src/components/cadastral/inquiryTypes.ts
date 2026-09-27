export type InquiryMode = 'none' | 'distance' | 'area' | 'coordinate' | 'volume';

export interface InquiryPoint {
  id: string;
  label: string;
  eastingFt: number;
  northingFt: number;
  elevationFt?: number;
  svgX: number;
  svgY: number;
  screenX?: number;
  screenY?: number;
  sheetXmm?: number;
  sheetYmm?: number;
}

export interface InquiryLog {
  id: string;
  timestamp: string;
  type: InquiryMode;
  title: string;
  content: string;
  details?: string;
}
