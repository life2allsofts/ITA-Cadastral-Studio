import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { TopMenuBar } from './components/TopMenuBar';
import { LeftMenuDrawer } from './components/LeftMenuDrawer';
import { RightMenuDrawer } from './components/RightMenuDrawer';
import { InteractiveMap } from './components/InteractiveMap';
import { CodeToMapEditor } from './components/CodeToMapEditor';
import { CSVUploader } from './components/CSVUploader';
import { KMLUploader } from './components/KMLUploader';
import { GeoJSONUploader } from './components/GeoJSONUploader';
import { GhanaGridConverter } from './components/GhanaGridConverter';
import { DataPreviewTable } from './components/DataPreviewTable';
import { UserGuideModal } from './components/UserGuideModal';
import { ExportModal } from './components/ExportModal';
import { CadastralPlanModal } from './components/CadastralPlanModal';
import { SitePlanEntryModal, CsvPointEntry } from './components/cadastral/SitePlanEntryModal';
import { CadastralStudioWorkspace } from './components/cad/CadastralStudioWorkspace';

import { MapDataset, AppSettings, SourceFormat, MapPoint, MapLine, DrawToolType } from './types';
import { BeaconEntry } from './utils/cadastralPlan';
import { parsePythonCode } from './utils/parsers';
import { SAMPLE_PYTHON_CODE } from './data/sampleDatasets';
import { X, ChevronLeft, ChevronRight, Layers, Table, Compass, Code, FileSpreadsheet, MapPin, Globe, ShieldCheck, DraftingCompass, ArrowRight } from 'lucide-react';
import { GisInquirySuite, InquiryToolMode } from './components/GisInquirySuite';
import { autoSaveWork, loadSavedWork, clearAutoSavedWork } from './utils/autoSaveManager';
import { wgs84ToGhanaGrid } from './utils/ghanaGrid';

const EMPTY_DATASET: MapDataset = {
  id: 'empty_project',
  title: 'New Survey Canvas',
  description: 'Blank map canvas ready for coordinate entry or data import',
  sourceFormat: 'code',
  points: [],
  lines: [],
  metadata: {
    figureTitle: '',
    crsUsed: 'Ghana Grid EPSG:2136 & WGS84',
  },
  createdAt: new Date().toISOString(),
};

export default function App() {
  // Load saved session on initialization (v3.2.2: Auto-Save / Session Recovery)
  const initialSavedWork = useRef(loadSavedWork()).current;

  // Application Workspace Mode: 'siteplan' (Primary Cadastral Site Plan Generator), 'gis' (Web GIS Map), or 'cad' (Cadastral Studio CAD)
  const [appMode, setAppMode] = useState<'siteplan' | 'gis' | 'cad'>(() => {
    if (initialSavedWork?.appMode) return initialSavedWork.appMode;
    return 'siteplan';
  });

  // Application State
  const [dataset, setDataset] = useState<MapDataset>(() => initialSavedWork?.dataset || EMPTY_DATASET);
  const [datasetHistory, setDatasetHistory] = useState<MapDataset[]>([]);
  const [datasetFuture, setDatasetFuture] = useState<MapDataset[]>([]);
  const [selectedPoint, setSelectedPoint] = useState<MapPoint | null>(null);

  // Helper to push history when modifying dataset
  const updateDatasetWithHistory = (updater: (prev: MapDataset) => MapDataset) => {
    setDatasetHistory((h) => [...h.slice(-30), dataset]);
    setDatasetFuture([]);
    setDataset(updater);
  };

  const handleUndo = () => {
    if (datasetHistory.length === 0) return;
    const previous = datasetHistory[datasetHistory.length - 1];
    setDatasetHistory((h) => h.slice(0, h.length - 1));
    setDatasetFuture((f) => [dataset, ...f]);
    setDataset(previous);
  };

  const handleRedo = () => {
    if (datasetFuture.length === 0) return;
    const next = datasetFuture[0];
    setDatasetFuture((f) => f.slice(1));
    setDatasetHistory((h) => [...h, dataset]);
    setDataset(next);
  };

  // Active workspace tab & Side Panel toggle (closed by default so map is unobstructed, especially on mobile)
  const [activeTab, setActiveTab] = useState<SourceFormat | 'inspector' | 'converter' | 'styling'>(
    () => (initialSavedWork?.activeTab as any) || 'code'
  );
  const [isSidePanelOpen, setIsSidePanelOpen] = useState(false);

  // Menu Bar Visibility State
  const [isTopMenuBarVisible, setIsTopMenuBarVisible] = useState(true);

  // Drawing & Coordinate Tool states shared between TopMenuBar and InteractiveMap
  const [activeDrawTool, setActiveDrawTool] = useState<DrawToolType>('none');
  const [isCoordToolOpen, setIsCoordToolOpen] = useState(false);

  // GIS Inquiry & Measurement Suite Modal State
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [inquiryMode, setInquiryMode] = useState<InquiryToolMode>('distance_bearing');

  // Cadastral Site Plan Modal state & drawn 4-corner box coordinates
  const [isCadastralPlanOpen, setIsCadastralPlanOpen] = useState(false);
  const [cadastralInitialPaperSize, setCadastralInitialPaperSize] = useState<any>(
    () => initialSavedWork?.cadastralPaperSize || 'A4'
  );
  const [cadastralInitialScaleRatio, setCadastralInitialScaleRatio] = useState<number>(
    () => initialSavedWork?.cadastralScaleRatio || 2500
  );
  const [cadastralInitialTab, setCadastralInitialTab] = useState<'preview' | 'details' | 'grid' | 'table' | 'roads' | 'diagram'>('preview');
  const [drawnCadastralBox, setDrawnCadastralBox] = useState<{
    eastingMin: number;
    eastingMax: number;
    northingMin: number;
    northingMax: number;
  } | null>(() => initialSavedWork?.drawnCadastralBox || null);
  const [cadastralInitialBeacons, setCadastralInitialBeacons] = useState<BeaconEntry[] | null>(null);
  const [cadastralInitialGridInterval, setCadastralInitialGridInterval] = useState<number | null>(null);
  const [cadastralInitialControlPoint, setCadastralInitialControlPoint] = useState<any | null>(null);
  const [cadastralInitialClosurePoint, setCadastralInitialClosurePoint] = useState<any | null>(null);
  const [cadastralInitialDiagramViewMode, setCadastralInitialDiagramViewMode] = useState<'site-plan' | 'diagram' | 'side-by-side' | null>(null);

  const handleOpenCadastralPlan = (
    boxOrPaperSize?: any,
    scaleRatio?: number,
    tab?: 'preview' | 'details' | 'grid' | 'table' | 'roads' | 'diagram'
  ) => {
    if (typeof boxOrPaperSize === 'object' && boxOrPaperSize !== null) {
      if ('beacons' in boxOrPaperSize && Array.isArray(boxOrPaperSize.beacons)) {
        setCadastralInitialBeacons(boxOrPaperSize.beacons);
      } else {
        setCadastralInitialBeacons(null);
      }
      if ('controlPoint' in boxOrPaperSize) {
        setCadastralInitialControlPoint(boxOrPaperSize.controlPoint);
      } else {
        setCadastralInitialControlPoint(null);
      }
      if ('closurePoint' in boxOrPaperSize) {
        setCadastralInitialClosurePoint(boxOrPaperSize.closurePoint);
      } else {
        setCadastralInitialClosurePoint(null);
      }
      if ('diagramViewMode' in boxOrPaperSize && boxOrPaperSize.diagramViewMode) {
        setCadastralInitialDiagramViewMode(boxOrPaperSize.diagramViewMode);
      } else {
        setCadastralInitialDiagramViewMode('site-plan');
      }
      if ('eastingMin' in boxOrPaperSize) {
        setDrawnCadastralBox({
          eastingMin: boxOrPaperSize.eastingMin,
          eastingMax: boxOrPaperSize.eastingMax,
          northingMin: boxOrPaperSize.northingMin,
          northingMax: boxOrPaperSize.northingMax,
        });
      } else {
        setDrawnCadastralBox(null);
      }
      if (boxOrPaperSize.paperSize) setCadastralInitialPaperSize(boxOrPaperSize.paperSize);
      if (boxOrPaperSize.scaleRatio) setCadastralInitialScaleRatio(boxOrPaperSize.scaleRatio);
      if (boxOrPaperSize.gridInterval) setCadastralInitialGridInterval(boxOrPaperSize.gridInterval);
      else setCadastralInitialGridInterval(1000);
      if (boxOrPaperSize.tab) setCadastralInitialTab(boxOrPaperSize.tab);
    } else if (typeof boxOrPaperSize === 'string') {
      setCadastralInitialBeacons(null);
      setCadastralInitialControlPoint(null);
      setCadastralInitialClosurePoint(null);
      setCadastralInitialDiagramViewMode('site-plan');
      setDrawnCadastralBox(null);
      setCadastralInitialPaperSize(boxOrPaperSize as any);
      if (scaleRatio) setCadastralInitialScaleRatio(scaleRatio);
      setCadastralInitialGridInterval(1000);
    } else {
      setCadastralInitialBeacons(null);
      setCadastralInitialControlPoint(null);
      setCadastralInitialClosurePoint(null);
      setCadastralInitialDiagramViewMode('site-plan');
      setDrawnCadastralBox(null);
      setCadastralInitialGridInterval(1000);
    }
    if (tab) {
      setCadastralInitialTab(tab);
    }
    setIsCadastralPlanOpen(true);
  };

  const handleOpenCSVImport = () => {
    setAppMode('gis');
    setActiveTab('csv');
    setIsSidePanelOpen(true);
  };

  const handleOpenSitePlanEntry = () => {
    setAppMode('siteplan');
    setIsSitePlanEntryOpen(true);
  };

  const handleOpenGisAreaPolygonTool = () => {
    setAppMode('gis');
    setActiveDrawTool('polygon');
    setIsSitePlanEntryOpen(false);
  };

  // Site Plan entry initial points state
  const [sitePlanInitialPoints, setSitePlanInitialPoints] = useState<CsvPointEntry[] | null>(null);

  const handleGeneratePlanFromEntry = (
    beacons: BeaconEntry[],
    regionalNumber?: string,
    paperSize?: any,
    scaleRatio?: number,
    controlPoint?: any,
    closurePoint?: any
  ) => {
    setAppMode('siteplan');
    handleOpenCadastralPlan({
      beacons,
      controlPoint,
      closurePoint,
      diagramViewMode: 'site-plan',
      paperSize: paperSize || cadastralInitialPaperSize || 'A4',
      scaleRatio: scaleRatio || cadastralInitialScaleRatio || 2500,
      gridInterval: 1000,
      tab: 'preview',
    });
    setIsSitePlanEntryOpen(false);
  };

  const handleShowOnGisMapFromEntry = (newDataset: MapDataset) => {
    updateDatasetWithHistory(() => newDataset);
    if (newDataset.points.length > 0) {
      setSelectedPoint(newDataset.points[0]);
    }
    setIsSitePlanEntryOpen(false);
    setIsTopMenuBarVisible(true);
    setActiveDrawTool('none');
    setAppMode('gis');
  };

  const handleBackToCsvImportFromGisMap = () => {
    const convertedPoints: CsvPointEntry[] = (dataset.points || []).map((pt, idx) => {
      const ghana =
        pt.eastingFt !== undefined && pt.northingFt !== undefined
          ? { eastingFt: pt.eastingFt, northingFt: pt.northingFt }
          : wgs84ToGhanaGrid(pt.lat, pt.lon);

      const groupLower = (pt.group || '').toLowerCase();
      let role: CsvPointEntry['role'] = 'corner';
      if (groupLower.includes('closure')) {
        role = 'closure';
      } else if (groupLower.includes('control')) {
        role = 'control';
      }

      return {
        id: pt.id || `gis_pt_${Date.now()}_${idx}`,
        northing: ghana.northingFt.toFixed(2),
        easting: ghana.eastingFt.toFixed(2),
        label: pt.name || `Pt #${idx + 1}`,
        role,
      };
    });

    setSitePlanInitialPoints(convertedPoints.length > 0 ? convertedPoints : null);
    setIsSitePlanEntryOpen(true);
    setActiveDrawTool('none');
    setAppMode('siteplan');
  };

  const handleShowOnGisMapFromCadastral = (newDataset: MapDataset) => {
    updateDatasetWithHistory(() => newDataset);
    if (newDataset.points.length > 0) {
      setSelectedPoint(newDataset.points[0]);
    }
    setIsCadastralPlanOpen(false);
    setDrawnCadastralBox(null);
    setCadastralInitialBeacons(null);
    setCadastralInitialGridInterval(null);
    setCadastralInitialControlPoint(null);
    setCadastralInitialClosurePoint(null);
    setCadastralInitialDiagramViewMode(null);
    setIsTopMenuBarVisible(true);
    setActiveDrawTool('none');
    setAppMode('gis');
  };

  const handleBackToCsvImportFromCadastral = (
    points?: CsvPointEntry[],
    paperSize?: any,
    scaleRatio?: number
  ) => {
    if (points && points.length > 0) {
      setSitePlanInitialPoints(points);
    }
    if (paperSize) setCadastralInitialPaperSize(paperSize);
    if (scaleRatio) setCadastralInitialScaleRatio(scaleRatio);
    setIsCadastralPlanOpen(false);
    setIsSitePlanEntryOpen(true);
    setAppMode('siteplan');
  };

  const handleOpenInquirySuite = (mode?: string) => {
    if (mode) {
      setInquiryMode(mode as InquiryToolMode);
    }
    setIsInquiryOpen(true);
  };

  // Workspace Fullscreen State & Transient Notice Banner
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFullscreenNotice, setShowFullscreenNotice] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isFullscreen) {
      setShowFullscreenNotice(true);
      const timer = setTimeout(() => {
        setShowFullscreenNotice(false);
      }, 3500);
      return () => clearTimeout(timer);
    } else {
      setShowFullscreenNotice(false);
    }
  }, [isFullscreen]);

  // Drawer toggles
  const [isLeftMenuOpen, setIsLeftMenuOpen] = useState(false);
  const [isRightMenuOpen, setIsRightMenuOpen] = useState(false);

  // Modal toggles (v3.3.7: Dashboard greets every user immediately; Guide & Entry modal open only on user click)
  const [isSitePlanEntryOpen, setIsSitePlanEntryOpen] = useState<boolean>(false);
  const [isUserGuideOpen, setIsUserGuideOpen] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);

  // Global Keyboard Shortcuts for GIS Map (Ctrl+Z / Cmd+Z, Ctrl+Y / Ctrl+Shift+Z / Cmd+Shift+Z)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid intercepting if typing in input, textarea, or if cadastral plan modal is open
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (isCadastralPlanOpen || isExportModalOpen || isUserGuideOpen || isInquiryOpen) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [datasetHistory, datasetFuture, dataset, isCadastralPlanOpen, isExportModalOpen, isUserGuideOpen, isInquiryOpen]);

  // Settings (v3.2.2: Ghana Grid and Geo Grid lines & values on GIS map are OFF by default)
  const [settings, setSettings] = useState<AppSettings>(() => {
    const savedSettings = initialSavedWork?.settings || {};
    const isPreV321 = !initialSavedWork?.version || initialSavedWork.version < '3.2.2';
    return {
      theme: 'slate',
      darkMode: true,
      defaultBasemap: 'osm',
      coordDisplayMode: 'both',
      autoConnectTransect: false,
      showGridOverlay: false,
      gridOverlayMode: 'none',
      showGeoGrid: false,
      showGhanaGrid: false,
      showPointLabels: true,
      showCanvasInspector: false,
      showCanvasLegend: true,
      showCanvasControls: false,
      showNavInspector: true,
      exportDpi: 300,
      ...savedSettings,
      ...(isPreV321
        ? {
            showGridOverlay: false,
            gridOverlayMode: 'none' as const,
            showGeoGrid: false,
            showGhanaGrid: false,
          }
        : {}),
    };
  });

  // Automatically persist workspace state on changes (v3.2.2: Auto-Save)
  useEffect(() => {
    autoSaveWork({
      appMode,
      dataset,
      activeTab,
      isCadastralPlanOpen,
      cadastralPaperSize: cadastralInitialPaperSize,
      cadastralScaleRatio: cadastralInitialScaleRatio,
      drawnCadastralBox,
      settings,
    });
  }, [
    appMode,
    dataset,
    activeTab,
    isCadastralPlanOpen,
    cadastralInitialPaperSize,
    cadastralInitialScaleRatio,
    drawnCadastralBox,
    settings,
  ]);

  // Real-time Cursor Coordinates & Map Action Handlers (Zoom, Recenter, Fullscreen)
  const [cursorPos, setCursorPos] = useState<{ lat: number; lon: number; eastingFt: number; northingFt: number } | null>(null);
  const mapActionsRef = useRef<{ zoomIn: () => void; zoomOut: () => void; recenter: () => void; toggleFullscreen: () => void } | null>(null);

  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const handleDatasetParsed = (newDataset: MapDataset) => {
    updateDatasetWithHistory(() => newDataset);
    if (newDataset.points.length > 0) {
      setSelectedPoint(newDataset.points[0]);
    }
  };

  const handleAddConvertedPoint = (pt: MapPoint) => {
    updateDatasetWithHistory((prev) => ({
      ...prev,
      points: [...prev.points, pt],
    }));
    setSelectedPoint(pt);
  };

  const handleAddPointFromMap = (pt: MapPoint) => {
    updateDatasetWithHistory((prev) => ({
      ...prev,
      points: [...prev.points, pt],
    }));
    setSelectedPoint(pt);
  };

  const handleUpdatePoint = (updatedPoint: MapPoint) => {
    updateDatasetWithHistory((prev) => {
      const oldPt = prev.points.find((p) => p.id === updatedPoint.id);
      const moved =
        oldPt &&
        (Math.abs(oldPt.lat - updatedPoint.lat) > 1e-9 || Math.abs(oldPt.lon - updatedPoint.lon) > 1e-9);

      const nextLines =
        moved && oldPt && prev.lines
          ? prev.lines.map((line) => ({
              ...line,
              coordinates: line.coordinates.map((coord) =>
                Math.abs(coord[0] - oldPt.lat) < 1e-5 && Math.abs(coord[1] - oldPt.lon) < 1e-5
                  ? ([updatedPoint.lat, updatedPoint.lon] as [number, number])
                  : coord
              ),
            }))
          : prev.lines;

      return {
        ...prev,
        points: prev.points.map((p) => (p.id === updatedPoint.id ? updatedPoint : p)),
        lines: nextLines,
      };
    });
    setSelectedPoint(updatedPoint);
  };

  const handleDeletePoint = (pointId: string) => {
    updateDatasetWithHistory((prev) => {
      const oldPt = prev.points.find((p) => p.id === pointId);
      const nextLines =
        oldPt && prev.lines
          ? prev.lines
              .map((line) => {
                const filtered = line.coordinates.filter(
                  (coord) =>
                    !(Math.abs(coord[0] - oldPt.lat) < 1e-5 && Math.abs(coord[1] - oldPt.lon) < 1e-5)
                );
                if (line.isPolygon && filtered.length >= 3) {
                  const first = filtered[0];
                  const last = filtered[filtered.length - 1];
                  if (Math.abs(first[0] - last[0]) > 1e-6 || Math.abs(first[1] - last[1]) > 1e-6) {
                    filtered.push([first[0], first[1]]);
                  }
                }
                return { ...line, coordinates: filtered };
              })
              .filter((line) => line.coordinates.length >= 2)
          : prev.lines;

      return {
        ...prev,
        points: prev.points.filter((p) => p.id !== pointId),
        lines: nextLines,
      };
    });
    if (selectedPoint?.id === pointId) {
      setSelectedPoint(null);
    }
  };

  const handleAddLineFromMap = (line: MapLine, points?: MapPoint[]) => {
    updateDatasetWithHistory((prev) => {
      const existingPointIds = new Set(prev.points.map((p) => p.id));
      const pointsToAdd = (points || []).filter((p) => !existingPointIds.has(p.id));
      return {
        ...prev,
        points: [...prev.points, ...pointsToAdd],
        lines: [...(prev.lines || []), line],
      };
    });
  };

  const handleDeleteLineFromMap = (lineId: string) => {
    updateDatasetWithHistory((prev) => ({
      ...prev,
      lines: (prev.lines || []).filter((l) => l.id !== lineId),
    }));
  };

  const handleConfirmClearCanvas = () => {
    updateDatasetWithHistory(() => EMPTY_DATASET);
    setSelectedPoint(null);
    setIsConfirmClearOpen(false);
    clearAutoSavedWork();
  };

  // Full Screen Workspace Toggle Handler
  const toggleFullscreen = () => {
    const nextState = !isFullscreen;
    setIsFullscreen(nextState);

    if (workspaceRef.current) {
      if (nextState) {
        if (workspaceRef.current.requestFullscreen) {
          workspaceRef.current.requestFullscreen().catch(() => {});
        }
      } else {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    }
  };

  // Sync state with native fullscreen changes & ESC key
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        setIsFullscreen(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  const handleToggleDataTable = () => {
    if (isSidePanelOpen && activeTab === 'inspector') {
      setIsSidePanelOpen(false);
    } else {
      setActiveTab('inspector');
      setIsSidePanelOpen(true);
    }
  };

  return (
    <div
      ref={workspaceRef}
      className={`h-screen w-screen flex flex-col overflow-hidden font-sans ${settings.darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'}`}
    >
      {/* Top Header Navigation */}
      <Header
        dataset={dataset}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onToggleLeftMenu={() => setIsLeftMenuOpen(!isLeftMenuOpen)}
        onToggleRightMenu={() => setIsRightMenuOpen(!isRightMenuOpen)}
        onOpenUserGuide={() => setIsUserGuideOpen(true)}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onForgeMap={() => setActiveTab('code')}
        isTopMenuBarVisible={isTopMenuBarVisible}
        onToggleTopMenuBar={() => setIsTopMenuBarVisible(!isTopMenuBarVisible)}
        appMode={appMode}
        onToggleAppMode={setAppMode}
        onOpenSitePlanEntry={handleOpenSitePlanEntry}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
      />

      {/* Conditionally Render Cadastral Studio CAD Environment, Site Plan Generator Workspace, or GIS Map Workspace */}
      {appMode === 'cad' ? (
        <main className="flex-1 h-0 min-h-0 w-full flex relative overflow-hidden bg-slate-950">
          <CadastralStudioWorkspace
            initialPoints={dataset.points}
            initialLines={dataset.lines}
            onOpenInstantSitePlan={handleOpenCadastralPlan}
            onCloseStudio={() => setAppMode('gis')}
            onOpenUserGuide={() => setIsUserGuideOpen(true)}
          />
        </main>
      ) : appMode === 'siteplan' ? (
        <main className="flex-1 h-0 min-h-0 w-full flex flex-col relative overflow-hidden bg-slate-950 text-slate-100 select-none">
          {/* Top Sub-Header for Cadastral Site Plan Studio */}
          <div className="bg-slate-900/90 border-b border-slate-800 px-3 sm:px-4 py-2 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/40 shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-extrabold text-xs sm:text-sm text-white tracking-tight truncate">
                    Cadastral Site Plan Generator
                  </h2>
                  <span className="text-[10px] font-semibold text-amber-300 font-mono shrink-0">
                    PRIMARY
                  </span>
                </div>
                <p className="hidden sm:block text-[11px] text-slate-400 truncate">
                  Ghana National Grid (EPSG:2136) · Standard 4-Grid Interval Graticule &amp; Boundary Schedules
                </p>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2 shrink-0">
              <button
                onClick={handleOpenSitePlanEntry}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Import CSV / Enter Coordinates</span>
              </button>

              <button
                onClick={handleOpenGisAreaPolygonTool}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Delineate parcel on GIS Map using satellite imagery and Area Polygon tool"
              >
                <MapPin className="w-3.5 h-3.5 text-pink-400" />
                <span>Area Polygon Tool</span>
              </button>

              {cadastralInitialBeacons && cadastralInitialBeacons.length >= 3 && (
                <button
                  onClick={() => setIsCadastralPlanOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Table className="w-3.5 h-3.5 text-purple-400" />
                  <span>View Active Sheet ({cadastralInitialBeacons.length} pts)</span>
                </button>
              )}
            </div>
          </div>

          {/* Site Plan Generator Dashboard & Overview */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-5 md:p-7 flex flex-col items-center justify-start max-w-5xl mx-auto w-full space-y-3.5 sm:space-y-5">
            {/* Hero Launch Card */}
            <div className="w-full p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-amber-500/15 via-amber-950/25 to-slate-900 border border-amber-500/40 shadow-2xl relative overflow-hidden">
              <div className="relative z-10 space-y-2 sm:space-y-2.5">
                <div className="inline-flex items-center gap-2 text-amber-300 text-[11px] sm:text-xs font-bold">
                  <Compass className="w-3.5 h-3.5 text-amber-400" />
                  <span>ITA-Cadastral-Studio Workspace · v3.3.7</span>
                </div>
                <h3 className="text-base sm:text-2xl font-black text-white tracking-tight leading-snug">
                  From coordinate data or field capture to a cadastral plan.
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
                  Bring coordinates from Ghana Grid (EPSG:2136), WGS84, or CSV files or capture corners directly using a mobile phone or interactive GIS map to generate plans formatted with reference to the Ghana Technical Guidelines (2008).
                </p>

                <div className="pt-1 flex flex-wrap gap-2">
                  <button
                    onClick={handleOpenSitePlanEntry}
                    className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Open Site Plan Generator</span>
                  </button>

                  <button
                    onClick={() => setAppMode('gis')}
                    className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/40 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Open Interactive GIS Map</span>
                  </button>

                  {cadastralInitialBeacons && cadastralInitialBeacons.length >= 3 && (
                    <button
                      onClick={() => setIsCadastralPlanOpen(true)}
                      className="md:hidden px-3.5 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Table className="w-3.5 h-3.5 text-purple-400" />
                      <span>Active Sheet ({cadastralInitialBeacons.length} pts)</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Compact Workflow Action Buttons (shows all modes cleanly on mobile & desktop) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-2.5 w-full">
              <button
                type="button"
                onClick={handleOpenSitePlanEntry}
                className="w-full p-2.5 sm:p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/50 transition-all cursor-pointer group flex items-center justify-between gap-2.5 text-left shadow-md"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-xs sm:text-sm text-white group-hover:text-amber-300 transition-colors truncate">
                      1. Import CSV File
                    </h4>
                    <p className="text-[11px] text-slate-400 truncate">
                      Northings, Eastings, Label · Upload or paste
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={handleOpenSitePlanEntry}
                className="w-full p-2.5 sm:p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/50 transition-all cursor-pointer group flex items-center justify-between gap-2.5 text-left shadow-md"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 flex items-center justify-center shrink-0">
                    <Table className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-xs sm:text-sm text-white group-hover:text-cyan-300 transition-colors truncate">
                      2. Enter Coordinates Manually
                    </h4>
                    <p className="text-[11px] text-slate-400 truncate">
                      Ghana Grid (ft) or WGS84 corner table
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setAppMode('gis')}
                className="w-full p-2.5 sm:p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/50 transition-all cursor-pointer group flex items-center justify-between gap-2.5 text-left shadow-md"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 flex items-center justify-center shrink-0">
                    <Globe className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-xs sm:text-sm text-white group-hover:text-emerald-300 transition-colors truncate">
                      3. Interactive GIS Map
                    </h4>
                    <p className="text-[11px] text-slate-400 truncate">
                      OSM, satellite imagery &amp; phone GNSS capture
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={handleOpenGisAreaPolygonTool}
                className="w-full p-2.5 sm:p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-pink-500/50 transition-all cursor-pointer group flex items-center justify-between gap-2.5 text-left shadow-md"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-pink-500/20 border border-pink-500/40 text-pink-400 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-xs sm:text-sm text-white group-hover:text-pink-300 transition-colors truncate">
                      4. Area Polygon Tool (GIS)
                    </h4>
                    <p className="text-[11px] text-slate-400 truncate">
                      Digitise plot corners on satellite &amp; draft plan
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-pink-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setAppMode('cad')}
                className="w-full p-2.5 sm:p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-purple-500/50 transition-all cursor-pointer group flex items-center justify-between gap-2.5 text-left shadow-md"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-500/40 text-purple-300 flex items-center justify-center shrink-0">
                    <DraftingCompass className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-xs sm:text-sm text-white group-hover:text-purple-300 transition-colors truncate">
                      5. Cadastral Studio (CAD)
                    </h4>
                    <p className="text-[11px] text-slate-400 truncate">
                      COGO traverse, OSNAP drafting &amp; DXF tools
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-purple-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  handleGeneratePlanFromEntry([
                    { id: 'b1', name: 'SGGA B1258/26/1', northingFt: 390532.20, eastingFt: 1311436.47, lat: 5.6037, lon: -0.1870 },
                    { id: 'b2', name: 'SGGA B1258/26/2', northingFt: 390529.81, eastingFt: 1311622.44, lat: 5.6037, lon: -0.1865 },
                    { id: 'b3', name: 'SGGA B1258/26/3', northingFt: 390291.10, eastingFt: 1311579.07, lat: 5.6030, lon: -0.1866 },
                    { id: 'b4', name: 'SGGA B1258/26/4', northingFt: 390305.96, eastingFt: 1311474.76, lat: 5.6031, lon: -0.1869 },
                  ], 'SGGA B1258/26', 'A4', 2500);
                }}
                className="w-full p-2.5 sm:p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/50 transition-all cursor-pointer group flex items-center justify-between gap-2.5 text-left shadow-md"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center shrink-0">
                    <Compass className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-xs sm:text-sm text-white group-hover:text-amber-300 transition-colors truncate">
                      6. Load Sample Plan
                    </h4>
                    <p className="text-[11px] text-slate-400 truncate">
                      SGGA B1258/26 · Instant 4-corner sheet
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              </button>
            </div>

            {/* Technical Guidelines & Cartographic Standards */}
            <div className="w-full p-3.5 sm:p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5 text-xs text-slate-300">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-200 text-[11px] sm:text-xs tracking-wider flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  Ghana Technical Guidelines (2008) Cartographic Specifications
                </span>
                <span className="text-[10px] sm:text-[11px] font-mono text-cyan-400 font-bold">
                  EPSG:2136 Golden West
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <strong className="text-amber-300 block mb-0.5">4-Grid Graticule</strong>
                  1,000 ft interval, values &amp; Golden West coordinates.
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <strong className="text-cyan-300 block mb-0.5">Boundary Schedule</strong>
                  WCB bearings, distances (ft/m), Acres &amp; Hectares.
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <strong className="text-emerald-300 block mb-0.5">Diagram of Survey</strong>
                  Movable control base, rays &amp; closure tie (&lt;&lt; / &gt;&gt;).
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <strong className="text-pink-300 block mb-0.5">Cadastral 3-Column Footer</strong>
                  Surveyor declaration, Seal &amp; Regional Surveyor block.
                </div>
              </div>
            </div>

            {/* Professional Responsibility Notice */}
            <div className="w-full p-3.5 sm:p-4 rounded-2xl bg-slate-900/90 border border-amber-500/35 space-y-1.5 text-xs text-slate-200">
              <div className="flex items-center gap-2 font-bold text-amber-300 text-xs sm:text-sm">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Professional Responsibility &amp; Licensed Surveyor Review</span>
              </div>
              <p className="text-xs sm:text-[13px] text-white font-semibold leading-relaxed">
                The resulting plans and data can be reviewed by licensed surveyors, who determine whether the source data and generated output are suitable for their intended purpose.
              </p>
              <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">
                ITA-Cadastral-Studio automates data processing and plan generation. It does not independently certify boundary positions or guarantee that every output meets the accuracy requirements of every surveying purpose. The licensed surveyor remains responsible for assessing the source data and determining the suitability of the resulting plan.
              </p>
            </div>
          </div>
        </main>
      ) : (
        <>
          {/* Extensible Top Menu Bar */}
          <TopMenuBar
            isVisible={isTopMenuBarVisible}
            onToggleVisibility={() => setIsTopMenuBarVisible(false)}
            activeTab={activeTab}
            onSelectTab={(tab) => {
              setActiveTab(tab);
              setIsSidePanelOpen(true);
            }}
            isSidePanelOpen={isSidePanelOpen}
            onToggleDataTable={handleToggleDataTable}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onOpenUserGuide={() => setIsUserGuideOpen(true)}
            onOpenExportModal={() => setIsExportModalOpen(true)}
            onOpenCadastralPlan={() => handleOpenCadastralPlan()}
            onOpenSitePlanEntry={handleOpenSitePlanEntry}
            onBackToCsvImport={handleBackToCsvImportFromGisMap}
            onNewProject={() => setIsConfirmClearOpen(true)}
            activeDrawTool={activeDrawTool}
            onSelectDrawTool={(tool) => setActiveDrawTool(tool)}
            onOpenInquirySuite={handleOpenInquirySuite}
            isCoordToolOpen={isCoordToolOpen}
            onToggleCoordTool={() => setIsCoordToolOpen((prev) => !prev)}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            cursorPos={cursorPos}
            onZoomIn={() => mapActionsRef.current?.zoomIn()}
            onZoomOut={() => mapActionsRef.current?.zoomOut()}
            onRecenter={() => mapActionsRef.current?.recenter()}
            onUndo={handleUndo}
            onRedo={handleRedo}
            canUndo={datasetHistory.length > 0}
            canRedo={datasetFuture.length > 0}
          />

          {/* Top-Left Hamburger Drawer (Workspace & Data Tools) */}
          <LeftMenuDrawer
            isOpen={isLeftMenuOpen}
            onClose={() => setIsLeftMenuOpen(false)}
            activeTab={activeTab}
            onSelectTab={(tab) => {
              setActiveTab(tab);
              setIsSidePanelOpen(true);
            }}
            onOpenUserGuide={() => setIsUserGuideOpen(true)}
            onOpenExportModal={() => setIsExportModalOpen(true)}
            onOpenCadastralPlan={() => handleOpenCadastralPlan()}
            onOpenSitePlanEntry={handleOpenSitePlanEntry}
            onBackToCsvImport={handleBackToCsvImportFromGisMap}
            onNewProject={() => setIsConfirmClearOpen(true)}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onOpenInquirySuite={handleOpenInquirySuite}
            onSelectDrawTool={(tool) => setActiveDrawTool(tool)}
            isTopMenuBarVisible={isTopMenuBarVisible}
            onToggleTopMenuBar={() => setIsTopMenuBarVisible(!isTopMenuBarVisible)}
          />

          {/* Main GIS App Body Workspace */}
          <main
            className={
              isFullscreen
                ? 'flex-1 h-0 min-h-0 w-full flex relative z-0 overflow-hidden bg-slate-950'
                : 'flex-1 h-0 min-h-0 w-full flex relative z-0 overflow-hidden'
            }
          >
            {/* Full Screen Mode Notice Banner (Transient - disappears after 3.5s) */}
            {isFullscreen && showFullscreenNotice && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 bg-slate-900/95 border border-amber-500/40 px-3.5 py-1.5 rounded-full shadow-2xl text-amber-400 text-xs font-bold flex items-center gap-2 animate-in fade-in zoom-in duration-200">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <span>Full Screen Interactive Workspace</span>
                <button
                  onClick={toggleFullscreen}
                  className="ml-2 px-2.5 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 text-[10px] font-mono transition-colors cursor-pointer border border-amber-500/30"
                >
                  ESC to Exit
                </button>
              </div>
            )}

            {/* Left Input & Processing Side Panel */}
            {isSidePanelOpen && (
              <div className="w-80 md:w-96 h-full border-r border-slate-800 bg-slate-900 flex flex-col z-20 shrink-0 shadow-xl transition-all">
                {/* Tab Bar Controls */}
                <div className="bg-slate-950/80 p-2 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
                    {[
                      { id: 'code', label: 'Code', icon: <Code className="w-3.5 h-3.5 text-amber-400" /> },
                      { id: 'csv', label: 'CSV', icon: <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" /> },
                      { id: 'ghana_grid', label: 'Grid', icon: <Compass className="w-3.5 h-3.5 text-yellow-400" /> },
                      { id: 'kml', label: 'KML', icon: <MapPin className="w-3.5 h-3.5 text-purple-400" /> },
                      { id: 'geojson', label: 'GeoJSON', icon: <Globe className="w-3.5 h-3.5 text-cyan-400" /> },
                      { id: 'inspector', label: 'Table', icon: <Table className="w-3.5 h-3.5 text-blue-400" /> },
                    ].map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id as any)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap ${
                          activeTab === t.id
                            ? 'bg-slate-800 text-white border border-slate-700 shadow'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {t.icon}
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setIsSidePanelOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 shrink-0"
                    title="Collapse Panel"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>

                {/* Active Panel Content */}
                <div className="flex-1 overflow-y-auto">
                  {activeTab === 'code' && <CodeToMapEditor onDatasetParsed={handleDatasetParsed} />}
                  {activeTab === 'csv' && (
                    <CSVUploader
                      onDatasetParsed={handleDatasetParsed}
                      onOpenCadastralPlan={handleOpenCadastralPlan}
                      onOpenUserGuide={() => setIsUserGuideOpen(true)}
                    />
                  )}
                  {activeTab === 'kml' && <KMLUploader onDatasetParsed={handleDatasetParsed} />}
                  {activeTab === 'geojson' && <GeoJSONUploader onDatasetParsed={handleDatasetParsed} />}
                  {activeTab === 'ghana_grid' && <GhanaGridConverter onAddPointToMap={handleAddConvertedPoint} />}
                  {activeTab === 'inspector' && (
                    <DataPreviewTable
                      dataset={dataset}
                      onUpdateDataset={setDataset}
                      onSelectPoint={setSelectedPoint}
                      selectedPointId={selectedPoint?.id}
                    />
                  )}
                </div>
              </div>
            )}

            {/* Central Map Canvas */}
            <div id="interactive-map-container" className="flex-1 h-full w-full min-h-0 relative overflow-hidden">
              <InteractiveMap
                dataset={dataset}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                onSelectPoint={setSelectedPoint}
                selectedPointId={selectedPoint?.id}
                onOpenExportModal={() => setIsExportModalOpen(true)}
                onOpenCadastralPlan={handleOpenCadastralPlan}
                onToggleFullscreen={toggleFullscreen}
                isFullscreen={isFullscreen}
                onAddPoint={handleAddPointFromMap}
                onUpdatePoint={handleUpdatePoint}
                onDeletePoint={handleDeletePoint}
                onAddLine={handleAddLineFromMap}
                onDeleteLine={handleDeleteLineFromMap}
                onDatasetParsed={handleDatasetParsed}
                activeDrawTool={activeDrawTool}
                onSelectDrawTool={(tool) => setActiveDrawTool(tool)}
                isCoordToolOpen={isCoordToolOpen}
                onToggleCoordTool={() => setIsCoordToolOpen((prev) => !prev)}
                onBackToCsvImport={handleBackToCsvImportFromGisMap}
                onCursorMove={setCursorPos}
                onRegisterMapActions={(actions) => {
                  mapActionsRef.current = actions;
                }}
                className="w-full h-full"
              />
            </div>
          </main>
        </>
      )}

      {/* Global Platform Settings Drawer (Accessible from Site Plan, GIS & CAD Header) */}
      <RightMenuDrawer
        isOpen={isRightMenuOpen}
        onClose={() => setIsRightMenuOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onOpenUserGuide={() => setIsUserGuideOpen(true)}
        isTopMenuBarVisible={isTopMenuBarVisible}
        onToggleTopMenuBar={() => setIsTopMenuBarVisible(!isTopMenuBarVisible)}
      />

      {/* Interactive User Guide Modal / Floating Walkthrough Screen */}
      <UserGuideModal
        isOpen={isUserGuideOpen}
        onClose={() => {
          setIsUserGuideOpen(false);
        }}
        onTrySampleCode={() => {
          setActiveTab('code');
          setIsSidePanelOpen(true);
        }}
        onOpenCadastralPlan={(paperSize, scaleRatio, tab) => {
          handleOpenCadastralPlan({
            paperSize,
            scaleRatio,
            tab,
            diagramViewMode: 'site-plan',
          });
        }}
        onOpenCSVImport={handleOpenCSVImport}
        onOpenSitePlanEntry={handleOpenSitePlanEntry}
        onSwitchToCad={() => {
          setAppMode('cad');
        }}
        onSwitchToGis={() => {
          setAppMode('gis');
        }}
        onOpenCoordTool={() => {
          setIsCoordToolOpen(true);
        }}
      />

      {/* Export Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        dataset={dataset}
      />

      {/* Cadastral Site Plan Entry Modal (Primary Window) */}
      <SitePlanEntryModal
        isOpen={isSitePlanEntryOpen}
        onClose={() => setIsSitePlanEntryOpen(false)}
        onGeneratePlan={handleGeneratePlanFromEntry}
        onOpenGisAreaTool={handleOpenGisAreaPolygonTool}
        onShowOnGisMap={handleShowOnGisMapFromEntry}
        onContinueCurrentPlan={() => {
          handleOpenCadastralPlan({
            diagramViewMode: 'site-plan',
          });
          setIsSitePlanEntryOpen(false);
        }}
        currentBeaconCount={cadastralInitialBeacons?.length || (drawnCadastralBox ? 4 : 0)}
        initialPoints={sitePlanInitialPoints || undefined}
      />

      {/* Cadastral Site Plan Generator Modal */}
      <CadastralPlanModal
        isOpen={isCadastralPlanOpen}
        onClose={() => {
          setIsCadastralPlanOpen(false);
          setDrawnCadastralBox(null);
          setCadastralInitialBeacons(null);
          setCadastralInitialGridInterval(null);
          setCadastralInitialControlPoint(null);
          setCadastralInitialClosurePoint(null);
          setCadastralInitialDiagramViewMode(null);
        }}
        datasetPoints={dataset.points}
        datasetLines={dataset.lines}
        drawnBox={drawnCadastralBox}
        initialBeacons={cadastralInitialBeacons || undefined}
        initialPaperSize={cadastralInitialPaperSize}
        initialScaleRatio={cadastralInitialScaleRatio}
        initialGridInterval={cadastralInitialGridInterval || undefined}
        initialTab={cadastralInitialTab}
        initialControlPoint={cadastralInitialControlPoint}
        initialClosurePoint={cadastralInitialClosurePoint}
        initialDiagramViewMode={cadastralInitialDiagramViewMode || undefined}
        onDatasetParsed={(newDs) => updateDatasetWithHistory(() => newDs)}
        onOpenUserGuide={() => setIsUserGuideOpen(true)}
        onBackToCsvImport={handleBackToCsvImportFromCadastral}
        onShowOnGisMap={handleShowOnGisMapFromCadastral}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
      />

      {/* GIS Map Spatial Inquiry & Measurement Suite Drawer */}
      <GisInquirySuite
        isOpen={isInquiryOpen && appMode === 'gis'}
        onClose={() => setIsInquiryOpen(false)}
        dataset={dataset}
        onAddPoint={handleAddPointFromMap}
        onAddLine={handleAddLineFromMap}
        onOpenCadastralPlan={handleOpenCadastralPlan}
        cursorPos={cursorPos}
        initialMode={inquiryMode}
      />

      {/* Clear Canvas / New Project Confirmation Modal */}
      {isConfirmClearOpen && (
        <div className="fixed inset-0 z-[1000000] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
            onClick={() => setIsConfirmClearOpen(false)}
          />
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 flex items-center justify-center mb-4">
              <X className="w-6 h-6 stroke-[2.5]" />
            </div>
            <h3 className="text-lg font-extrabold text-white tracking-tight">Start New Project / Clear Canvas?</h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Are you sure you want to clear the active map view and reset everything? All current points, lines, polygons, and imported layers will be permanently removed.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setIsConfirmClearOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmClearCanvas}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-amber-600 hover:from-red-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold shadow-lg shadow-red-500/20 transition-all cursor-pointer"
              >
                Yes, Clear Canvas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

