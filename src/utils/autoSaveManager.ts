/**
 * ITA-Cadastral-Studio v3.3.7 - Auto-Save & Session Recovery Service
 * Automatically persists user work to localStorage and provides safe recovery
 * so accidental browser refreshes never cause data loss.
 */

import { MapDataset, AppSettings, DrawToolType } from '../types';
import { CadastralPlanConfig } from './cadastralPlan';
import { CadProject } from '../types/cadSurveyTypes';

export interface ExtractedPlotCornerStorage {
  id: string;
  index: number;
  name: string;
  lat: number;
  lng: number;
  eastingFt: number;
  northingFt: number;
  eastingM: number;
  northingM: number;
  timestamp: string;
}

export interface ItaCadastralAutoSaveData {
  version: string;
  timestamp: string;
  appMode: 'siteplan' | 'gis' | 'cad';
  dataset: MapDataset;
  cadastralConfig?: CadastralPlanConfig;
  cadProject?: CadProject;
  extractedCorners?: ExtractedPlotCornerStorage[];
  activeTab?: string;
  isCadastralPlanOpen?: boolean;
  cadastralPaperSize?: string;
  cadastralScaleRatio?: number;
  drawnCadastralBox?: {
    eastingMin: number;
    eastingMax: number;
    northingMin: number;
    northingMax: number;
  } | null;
  settings?: Partial<AppSettings>;
}

const STORAGE_KEY = 'ita_cadastral_studio_autosave_v337';
const PREV_STORAGE_KEY = 'ita_cadastral_studio_autosave_v336';
const CADASTRAL_STORAGE_KEY = 'ita_cadastral_studio_cadastral_config_v337';
const PREV_CADASTRAL_STORAGE_KEY = 'ita_cadastral_studio_cadastral_config_v336';
const CAD_PROJECT_STORAGE_KEY = 'ita_cadastral_studio_cad_project_v337';
const PREV_CAD_PROJECT_STORAGE_KEY = 'ita_cadastral_studio_cad_project_v336';
const CORNERS_STORAGE_KEY = 'ita_cadastral_studio_extracted_corners_v337';
const PREV_CORNERS_STORAGE_KEY = 'ita_cadastral_studio_extracted_corners_v336';

let saveTimeout: ReturnType<typeof setTimeout> | null = null;

/**
 * Saves current application workspace state to localStorage (debounced)
 */
export function autoSaveWork(data: Partial<ItaCadastralAutoSaveData>, immediate: boolean = false) {
  const performSave = () => {
    try {
      const existing: Partial<ItaCadastralAutoSaveData> = loadSavedWork() || {};
      const updated: ItaCadastralAutoSaveData = {
        version: '3.3.7',
        timestamp: new Date().toISOString(),
        appMode: data.appMode ?? existing.appMode ?? 'siteplan',
        dataset: data.dataset ?? existing.dataset ?? {
          id: 'empty_project',
          title: 'New Survey Canvas',
          description: 'Blank map canvas ready for coordinate entry or data import',
          sourceFormat: 'code',
          points: [],
          lines: [],
          metadata: { figureTitle: '', crsUsed: 'Ghana Grid EPSG:2136 & WGS84' },
          createdAt: new Date().toISOString(),
        },
        cadastralConfig: data.cadastralConfig ?? existing.cadastralConfig,
        cadProject: data.cadProject ?? existing.cadProject,
        extractedCorners: data.extractedCorners ?? existing.extractedCorners,
        activeTab: data.activeTab ?? existing.activeTab ?? 'code',
        isCadastralPlanOpen: data.isCadastralPlanOpen ?? existing.isCadastralPlanOpen ?? false,
        cadastralPaperSize: data.cadastralPaperSize ?? existing.cadastralPaperSize ?? 'A4',
        cadastralScaleRatio: data.cadastralScaleRatio ?? existing.cadastralScaleRatio ?? 2500,
        drawnCadastralBox: data.drawnCadastralBox !== undefined ? data.drawnCadastralBox : existing.drawnCadastralBox,
        settings: data.settings ?? existing.settings,
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.warn('Auto-save to localStorage failed:', err);
    }
  };

  if (immediate) {
    if (saveTimeout) clearTimeout(saveTimeout);
    performSave();
  } else {
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(performSave, 400);
  }
}

/**
 * Loads saved application workspace state from localStorage
 */
export function loadSavedWork(): ItaCadastralAutoSaveData | null {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    let isPrev = false;
    if (!raw) {
      raw = localStorage.getItem(PREV_STORAGE_KEY);
      isPrev = true;
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ItaCadastralAutoSaveData;
    if (isPrev && parsed) {
      // Migrate from pre-v3.2.2: Turn Ghana grid and Geo grid off by default
      parsed.version = '3.2.2';
      if (parsed.settings) {
        parsed.settings = {
          ...parsed.settings,
          showGridOverlay: false,
          gridOverlayMode: 'none',
          showGeoGrid: false,
          showGhanaGrid: false,
        };
      }
    }
    return parsed;
  } catch (err) {
    console.warn('Failed to parse auto-saved session:', err);
    return null;
  }
}

/**
 * Specifically saves the Cadastral Plan config
 */
export function autoSaveCadastralConfig(config: CadastralPlanConfig) {
  try {
    localStorage.setItem(CADASTRAL_STORAGE_KEY, JSON.stringify(config));
    // Also sync into main workspace storage
    autoSaveWork({ cadastralConfig: config });
  } catch (err) {
    console.warn('Failed to save cadastral config:', err);
  }
}

/**
 * Loads the saved Cadastral Plan config
 */
export function loadSavedCadastralConfig(): CadastralPlanConfig | null {
  try {
    let raw = localStorage.getItem(CADASTRAL_STORAGE_KEY);
    if (!raw) {
      raw = localStorage.getItem(PREV_CADASTRAL_STORAGE_KEY);
    }
    if (!raw) {
      // Fallback to main session config
      const session = loadSavedWork();
      return session?.cadastralConfig || null;
    }
    return JSON.parse(raw) as CadastralPlanConfig;
  } catch (err) {
    console.warn('Failed to load cadastral config:', err);
    return null;
  }
}

/**
 * Saves extracted corners from the map
 */
export function autoSaveExtractedCorners(corners: any[]) {
  try {
    localStorage.setItem(CORNERS_STORAGE_KEY, JSON.stringify(corners));
    autoSaveWork({ extractedCorners: corners });
  } catch (err) {
    console.warn('Failed to save extracted corners:', err);
  }
}

/**
 * Loads extracted corners from the map
 */
export function loadSavedExtractedCorners(): any[] | null {
  try {
    let raw = localStorage.getItem(CORNERS_STORAGE_KEY);
    if (!raw) {
      raw = localStorage.getItem(PREV_CORNERS_STORAGE_KEY);
    }
    if (!raw) {
      const session = loadSavedWork();
      return session?.extractedCorners || null;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Failed to load extracted corners:', err);
    return null;
  }
}

/**
 * Saves CAD studio project
 */
export function autoSaveCadProject(project: CadProject) {
  try {
    localStorage.setItem(CAD_PROJECT_STORAGE_KEY, JSON.stringify(project));
    autoSaveWork({ cadProject: project });
  } catch (err) {
    console.warn('Failed to save CAD project:', err);
  }
}

/**
 * Loads CAD studio project
 */
export function loadSavedCadProject(): CadProject | null {
  try {
    let raw = localStorage.getItem(CAD_PROJECT_STORAGE_KEY);
    if (!raw) {
      raw = localStorage.getItem(PREV_CAD_PROJECT_STORAGE_KEY);
    }
    if (!raw) {
      const session = loadSavedWork();
      return session?.cadProject || null;
    }
    return JSON.parse(raw) as CadProject;
  } catch (err) {
    console.warn('Failed to load CAD project:', err);
    return null;
  }
}

/**
 * Clears all auto-saved work (for "Start Fresh" / Reset)
 */
export function clearAutoSavedWork() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(PREV_STORAGE_KEY);
    localStorage.removeItem(CADASTRAL_STORAGE_KEY);
    localStorage.removeItem(PREV_CADASTRAL_STORAGE_KEY);
    localStorage.removeItem(CAD_PROJECT_STORAGE_KEY);
    localStorage.removeItem(PREV_CAD_PROJECT_STORAGE_KEY);
    localStorage.removeItem(CORNERS_STORAGE_KEY);
    localStorage.removeItem(PREV_CORNERS_STORAGE_KEY);
  } catch (err) {
    console.warn('Failed to clear auto-saved work:', err);
  }
}
