/**
 * MapForge v3.2.0 - Auto-Save & Session Recovery Service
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

export interface MapForgeAutoSaveData {
  version: string;
  timestamp: string;
  appMode: 'gis' | 'cad';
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

const STORAGE_KEY = 'mapforge_autosave_v320';
const CADASTRAL_STORAGE_KEY = 'mapforge_cadastral_config_v320';
const CAD_PROJECT_STORAGE_KEY = 'mapforge_cad_project_v320';
const CORNERS_STORAGE_KEY = 'mapforge_extracted_corners_v320';

let saveTimeout: ReturnType<typeof setTimeout> | null = null;

/**
 * Saves current application workspace state to localStorage (debounced)
 */
export function autoSaveWork(data: Partial<MapForgeAutoSaveData>, immediate: boolean = false) {
  const performSave = () => {
    try {
      const existing: Partial<MapForgeAutoSaveData> = loadSavedWork() || {};
      const updated: MapForgeAutoSaveData = {
        version: '3.2.0',
        timestamp: new Date().toISOString(),
        appMode: data.appMode ?? existing.appMode ?? 'gis',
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
export function loadSavedWork(): MapForgeAutoSaveData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MapForgeAutoSaveData;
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
    const raw = localStorage.getItem(CADASTRAL_STORAGE_KEY);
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
    const raw = localStorage.getItem(CORNERS_STORAGE_KEY);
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
    const raw = localStorage.getItem(CAD_PROJECT_STORAGE_KEY);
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
    localStorage.removeItem(CADASTRAL_STORAGE_KEY);
    localStorage.removeItem(CAD_PROJECT_STORAGE_KEY);
    localStorage.removeItem(CORNERS_STORAGE_KEY);
  } catch (err) {
    console.warn('Failed to clear auto-saved work:', err);
  }
}
