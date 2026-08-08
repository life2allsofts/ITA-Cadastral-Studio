import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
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

import { MapDataset, AppSettings, SourceFormat, MapPoint, MapLine } from './types';
import { parsePythonCode } from './utils/parsers';
import { SAMPLE_PYTHON_CODE } from './data/sampleDatasets';
import { X, ChevronLeft, ChevronRight, Layers, Table, Compass, Code, FileSpreadsheet, MapPin, Globe } from 'lucide-react';

export default function App() {
  // Application State
  const [dataset, setDataset] = useState<MapDataset>(() => parsePythonCode(SAMPLE_PYTHON_CODE));
  const [selectedPoint, setSelectedPoint] = useState<MapPoint | null>(null);

  // Active workspace tab
  const [activeTab, setActiveTab] = useState<SourceFormat | 'inspector' | 'converter' | 'styling'>('code');
  const [isSidePanelOpen, setIsSidePanelOpen] = useState(true);

  // Workspace Fullscreen State
  const [isFullscreen, setIsFullscreen] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);

  // Drawer toggles
  const [isLeftMenuOpen, setIsLeftMenuOpen] = useState(false);
  const [isRightMenuOpen, setIsRightMenuOpen] = useState(false);

  // Modal toggles
  const [isUserGuideOpen, setIsUserGuideOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Settings
  const [settings, setSettings] = useState<AppSettings>({
    theme: 'slate',
    darkMode: true,
    defaultBasemap: 'carto-dark',
    coordDisplayMode: 'both',
    autoConnectTransect: true,
    showGridOverlay: true,
    showPointLabels: true,
    exportDpi: 300,
  });

  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const handleDatasetParsed = (newDataset: MapDataset) => {
    setDataset(newDataset);
    if (newDataset.points.length > 0) {
      setSelectedPoint(newDataset.points[0]);
    }
  };

  const handleAddConvertedPoint = (pt: MapPoint) => {
    setDataset((prev) => ({
      ...prev,
      points: [...prev.points, pt],
    }));
    setSelectedPoint(pt);
  };

  const handleAddPointFromMap = (pt: MapPoint) => {
    setDataset((prev) => ({
      ...prev,
      points: [...prev.points, pt],
    }));
    setSelectedPoint(pt);
  };

  const handleAddLineFromMap = (line: MapLine) => {
    setDataset((prev) => ({
      ...prev,
      lines: [...(prev.lines || []), line],
    }));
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
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
      />

      {/* Top-Right Hamburger Drawer (Version, Developed By, Settings & Support) */}
      <RightMenuDrawer
        isOpen={isRightMenuOpen}
        onClose={() => setIsRightMenuOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onOpenUserGuide={() => setIsUserGuideOpen(true)}
      />

      {/* Main App Body Workspace */}
      <main
        className={
          isFullscreen
            ? 'flex-1 h-0 min-h-0 w-full flex relative overflow-hidden bg-slate-950'
            : 'flex-1 h-0 min-h-0 w-full flex relative overflow-hidden'
        }
      >
        {/* Full Screen Mode Notice Banner */}
        {isFullscreen && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 bg-slate-900/95 border border-amber-500/40 px-3.5 py-1.5 rounded-full shadow-2xl text-amber-400 text-xs font-bold flex items-center gap-2">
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
              {activeTab === 'csv' && <CSVUploader onDatasetParsed={handleDatasetParsed} />}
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

        {/* Floating Toggle Panel Button if Panel Collapsed */}
        {!isSidePanelOpen && (
          <button
            onClick={() => setIsSidePanelOpen(true)}
            className="absolute top-4 left-4 z-20 p-2.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-amber-400 shadow-xl flex items-center gap-2 text-xs font-bold transition-all hover:scale-105"
            title="Expand Data Panel"
          >
            <ChevronRight className="w-4 h-4" />
            <span>Expand Panel</span>
          </button>
        )}

        {/* Central Map Canvas */}
        <div id="interactive-map-container" className="flex-1 h-full w-full min-h-0 relative overflow-hidden">
          <InteractiveMap
            dataset={dataset}
            settings={settings}
            onSelectPoint={setSelectedPoint}
            selectedPointId={selectedPoint?.id}
            onOpenExportModal={() => setIsExportModalOpen(true)}
            onToggleFullscreen={toggleFullscreen}
            isFullscreen={isFullscreen}
            onAddPoint={handleAddPointFromMap}
            onAddLine={handleAddLineFromMap}
            className="w-full h-full"
          />
        </div>
      </main>

      {/* Interactive User Guide Modal */}
      <UserGuideModal
        isOpen={isUserGuideOpen}
        onClose={() => setIsUserGuideOpen(false)}
        onTrySampleCode={() => {
          setActiveTab('code');
          setIsSidePanelOpen(true);
        }}
      />

      {/* Export Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        dataset={dataset}
      />
    </div>
  );
}

