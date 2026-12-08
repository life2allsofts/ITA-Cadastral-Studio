import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Compass,
  ArrowLeft,
  FileSpreadsheet,
  Upload,
  BookOpen,
  Printer,
  FileCode,
  Layers,
  Download,
  X,
  Undo2,
  Redo2,
  Lock,
  Unlock,
  Grid,
  ChevronDown,
  Check,
  MousePointer,
  Hand,
  Magnet,
  Settings2,
  Move,
  FileText,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Edit3,
  Sliders,
  Route,
  Settings,
  Map as MapIcon,
} from 'lucide-react';
import {
  CadastralPlanConfig,
  CadastralPaperSize,
  SnapSettings,
} from '../../utils/cadastralPlan';
import { CadastralToolMode } from './CadastralCommandBar';
import { PAPER_SIZES } from './CadastralCsvImportModal';
import { BrandLogo } from '../BrandLogo';

export const STUDIO_VIEWS: {
  id: 'preview' | 'details' | 'table' | 'grid' | 'roads' | 'diagram' | 'settings';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  desc: string;
}[] = [
  { id: 'preview', label: 'Plan Sheet', icon: FileText, desc: 'Interactive Cadastral Canvas & Print Preview' },
  { id: 'details', label: 'Titles & Info', icon: Edit3, desc: 'Client Names, Title, Surveyor & Survey Dates' },
  { id: 'table', label: 'Plan Table', icon: Layers, desc: 'Boundary Schedule, Beacons, Bearings & Distances' },
  { id: 'grid', label: 'Grid Setup', icon: Sliders, desc: 'Easting/Northing Grid Interval & Scale Ratios' },
  { id: 'roads', label: 'Roads', icon: Route, desc: 'Right-of-Way Road Corridors & Area Breakdown' },
  { id: 'diagram', label: 'Diagram of Survey', icon: Compass, desc: 'Not Drawn to Scale Survey Control Pillars & Rays' },
  { id: 'settings', label: 'Settings', icon: Settings, desc: 'Survey CSV Data Editor & Plot Coordinates' },
];

export interface CadastralModalHeaderProps {
  config: CadastralPlanConfig;
  onUpdateConfig: (updated: Partial<CadastralPlanConfig>) => void;
  activeTab: 'preview' | 'details' | 'grid' | 'table' | 'roads' | 'diagram' | 'settings';
  setActiveTab: (tab: 'preview' | 'details' | 'grid' | 'table' | 'roads' | 'diagram' | 'settings') => void;
  historyLength: number;
  futureLength: number;
  onUndo: () => void;
  onRedo: () => void;
  onAutoCenterGrid: (interval?: number, scaleRatio?: number, paperSize?: CadastralPaperSize) => void;
  toolMode: CadastralToolMode;
  setToolMode: (mode: CadastralToolMode) => void;
  snapSettings: SnapSettings;
  setSnapSettings: React.Dispatch<React.SetStateAction<SnapSettings>>;
  draggingElement: 'table' | 'northArrow' | 'layout' | null;
  onLayoutMouseDown: (e: React.MouseEvent) => void;
  previewZoom: number;
  setPreviewZoom: React.Dispatch<React.SetStateAction<number>>;
  previewFitScale: number;
  onResetLabelOffsets: () => void;
  onTriggerBackToCsv: () => void;
  onShowOnGisMap?: () => void;
  onOpenCsvImportModal?: () => void;
  onOpenUserGuide?: () => void;
  onPrint: () => void;
  onExportDXF: () => void;
  onExportDWG: () => void;
  onDownloadPng: () => void;
  isExporting: boolean;
  onClose: () => void;
}

export const CadastralModalHeader: React.FC<CadastralModalHeaderProps> = ({
  config,
  onUpdateConfig,
  activeTab,
  setActiveTab,
  historyLength,
  futureLength,
  onUndo,
  onRedo,
  onAutoCenterGrid,
  toolMode,
  setToolMode,
  snapSettings,
  setSnapSettings,
  draggingElement,
  onLayoutMouseDown,
  previewZoom,
  setPreviewZoom,
  previewFitScale,
  onResetLabelOffsets,
  onTriggerBackToCsv,
  onShowOnGisMap,
  onOpenCsvImportModal,
  onOpenUserGuide,
  onPrint,
  onExportDXF,
  onExportDWG,
  onDownloadPng,
  isExporting,
  onClose,
}) => {
  const [showPaperMenu, setShowPaperMenu] = useState(false);
  const [showStudioMenu, setShowStudioMenu] = useState(false);
  const [showSnapPopover, setShowSnapPopover] = useState(false);

  const paperButtonRef = useRef<HTMLButtonElement>(null);
  const studioButtonRef = useRef<HTMLButtonElement>(null);
  const snapButtonRef = useRef<HTMLButtonElement>(null);

  const paperDropdownRef = useRef<HTMLDivElement>(null);
  const studioDropdownRef = useRef<HTMLDivElement>(null);
  const snapDropdownRef = useRef<HTMLDivElement>(null);

  const [paperMenuPos, setPaperMenuPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [studioMenuPos, setStudioMenuPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [snapPopoverPos, setSnapPopoverPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const handleToggleStudioMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (showStudioMenu) {
      setShowStudioMenu(false);
    } else {
      if (studioButtonRef.current) {
        const rect = studioButtonRef.current.getBoundingClientRect();
        setStudioMenuPos({
          top: rect.bottom + 6,
          left: Math.max(8, Math.min(rect.left, window.innerWidth - 260)),
        });
      }
      setShowStudioMenu(true);
      setShowPaperMenu(false);
      setShowSnapPopover(false);
    }
  };

  const handleTogglePaperMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (showPaperMenu) {
      setShowPaperMenu(false);
    } else {
      if (paperButtonRef.current) {
        const rect = paperButtonRef.current.getBoundingClientRect();
        setPaperMenuPos({
          top: rect.bottom + 6,
          left: Math.max(8, Math.min(rect.left, window.innerWidth - 240)),
        });
      }
      setShowPaperMenu(true);
      setShowStudioMenu(false);
      setShowSnapPopover(false);
    }
  };

  const handleToggleSnapPopover = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (showSnapPopover) {
      setShowSnapPopover(false);
    } else {
      if (snapButtonRef.current) {
        const rect = snapButtonRef.current.getBoundingClientRect();
        setSnapPopoverPos({
          top: rect.bottom + 6,
          left: Math.max(8, Math.min(rect.left - 180, window.innerWidth - 260)),
        });
      }
      setShowSnapPopover(true);
      setShowStudioMenu(false);
      setShowPaperMenu(false);
    }
  };

  // Keep dropdown positions aligned when scrolling or resizing
  useEffect(() => {
    if (!showStudioMenu && !showPaperMenu && !showSnapPopover) return;

    const updatePositions = () => {
      if (showStudioMenu && studioButtonRef.current) {
        const rect = studioButtonRef.current.getBoundingClientRect();
        setStudioMenuPos({
          top: rect.bottom + 6,
          left: Math.max(8, Math.min(rect.left, window.innerWidth - 260)),
        });
      }
      if (showPaperMenu && paperButtonRef.current) {
        const rect = paperButtonRef.current.getBoundingClientRect();
        setPaperMenuPos({
          top: rect.bottom + 6,
          left: Math.max(8, Math.min(rect.left, window.innerWidth - 240)),
        });
      }
      if (showSnapPopover && snapButtonRef.current) {
        const rect = snapButtonRef.current.getBoundingClientRect();
        setSnapPopoverPos({
          top: rect.bottom + 6,
          left: Math.max(8, Math.min(rect.left - 180, window.innerWidth - 260)),
        });
      }
    };

    window.addEventListener('resize', updatePositions);
    window.addEventListener('scroll', updatePositions, true);
    return () => {
      window.removeEventListener('resize', updatePositions);
      window.removeEventListener('scroll', updatePositions, true);
    };
  }, [showStudioMenu, showPaperMenu, showSnapPopover]);

  // Click-outside listeners
  useEffect(() => {
    if (!showStudioMenu && !showPaperMenu && !showSnapPopover) return;

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        showStudioMenu &&
        studioDropdownRef.current &&
        !studioDropdownRef.current.contains(target) &&
        studioButtonRef.current &&
        !studioButtonRef.current.contains(target)
      ) {
        setShowStudioMenu(false);
      }
      if (
        showPaperMenu &&
        paperDropdownRef.current &&
        !paperDropdownRef.current.contains(target) &&
        paperButtonRef.current &&
        !paperButtonRef.current.contains(target)
      ) {
        setShowPaperMenu(false);
      }
      if (
        showSnapPopover &&
        snapDropdownRef.current &&
        !snapDropdownRef.current.contains(target) &&
        snapButtonRef.current &&
        !snapButtonRef.current.contains(target)
      ) {
        setShowSnapPopover(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [showStudioMenu, showPaperMenu, showSnapPopover]);

  return (
    <header className="no-print flex-shrink-0 bg-slate-950 border-b border-slate-800 select-none shadow-md z-40">
      {/* Header Row 1: Brand, Version & Primary Action Menus */}
      <div className="px-3 sm:px-4 py-2 border-b border-slate-800/80 flex items-center justify-between gap-2.5">
        {/* Left: Brand, Heading, Version Badge & Hints */}
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo size={28} />
          <div className="flex items-center gap-2 flex-nowrap min-w-0">
            <h2 className="font-serif text-sm sm:text-base font-bold text-slate-100 tracking-tight whitespace-nowrap">
              ITA-Cadastral-Studio
            </h2>
            <span className="text-[11px] font-mono font-bold text-amber-300 shrink-0">
              v3.3.7
            </span>
            <span className="hidden sm:inline text-[10px] font-mono font-bold text-cyan-300 shrink-0">
              EPSG:2136
            </span>
          </div>
        </div>

        {/* Right: Primary Menu Action Items */}
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {/* Back to CSV Import */}
          <button
            type="button"
            onClick={onTriggerBackToCsv}
            className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 hover:text-cyan-100 border border-cyan-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
            title="Return to CSV Import & Point Roles to reassign control point, closure point, or edit coordinates without re-uploading"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
            <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-400 hidden xs:inline" />
            <span>Back to CSV Import</span>
          </button>

          {/* Show on GIS Map */}
          {onShowOnGisMap && (
            <button
              type="button"
              onClick={onShowOnGisMap}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 hover:text-emerald-100 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
              title="Plot this parcel on the Interactive GIS Map (OpenStreetMap / Satellite)"
            >
              <MapIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span>Show on GIS Map</span>
            </button>
          )}

          {/* CSV Import */}
          {onOpenCsvImportModal ? (
            <button
              type="button"
              onClick={onOpenCsvImportModal}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 hover:text-emerald-100 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
              title="Import survey coordinates from CSV and assign point roles"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">CSV Import</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onTriggerBackToCsv}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 hover:text-emerald-100 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
              title="Import survey coordinates from CSV and assign point roles"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">CSV Import</span>
            </button>
          )}

          {onOpenUserGuide && (
            <button
              type="button"
              onClick={onOpenUserGuide}
              className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Open Interactive User Guide (Cadastral Sheet Tips)"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Guide</span>
            </button>
          )}

          <button
            type="button"
            onClick={onPrint}
            className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Print Cadastral Plan"
          >
            <Printer className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Print</span>
          </button>

          <button
            type="button"
            onClick={onExportDXF}
            className="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 hover:text-cyan-200 border border-cyan-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
            title="Save as standard AutoCAD DXF"
          >
            <FileCode className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Save as DXF</span>
          </button>

          <button
            type="button"
            onClick={onExportDWG}
            className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Export AutoCAD Drawing (DWG)"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden md:inline">DWG</span>
          </button>

          <button
            type="button"
            onClick={onDownloadPng}
            disabled={isExporting}
            className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm disabled:opacity-50"
            title="Export high-resolution PNG image"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isExporting ? 'Exporting...' : 'PNG'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-red-600 transition-colors cursor-pointer group shadow-sm ml-1"
            title="Close Cadastral Plan Generator (Esc)"
            aria-label="Close Cadastral Plan Generator"
          >
            <X className="w-4 h-4 transition-transform group-hover:scale-110" />
          </button>
        </div>
      </div>

      {/* Header Row 2: View Modes (Site Plan Only / Diagram Only / Side-by-Side) first, followed by History, Paper Size, Studio & Tool Mode */}
      <div className={`px-3 sm:px-4 py-1.5 bg-slate-900/95 ${activeTab === 'preview' ? 'border-b border-slate-800/70' : ''} flex flex-wrap items-center gap-2 relative z-30 select-none`}>
        {/* First on list: View Mode Switcher (Site Plan Only vs Diagram Only vs Side-by-Side) */}
        {activeTab === 'preview' && (
          <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-700 text-xs shrink-0">
            <button
              type="button"
              onClick={() => onUpdateConfig({ diagramViewMode: 'site-plan' })}
              className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                (config.diagramViewMode || 'site-plan') === 'site-plan'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-extrabold'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Display Standard Site Plan Only"
            >
              <FileText className="w-3 h-3 shrink-0" />
              <span>Site Plan Only</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateConfig({ diagramViewMode: 'diagram', showDiagramOfSurvey: true })}
              className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                config.diagramViewMode === 'diagram'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-extrabold'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Display Diagram of Survey Only (Not Drawn to Scale)"
            >
              <Compass className="w-3 h-3 shrink-0" />
              <span>Diagram Only</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateConfig({ diagramViewMode: 'side-by-side', showDiagramOfSurvey: true })}
              className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                config.diagramViewMode === 'side-by-side'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-extrabold'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Display Plan Sheet & Diagram of Survey Side-by-Side"
            >
              <Layers className="w-3 h-3 shrink-0" />
              <span>Side-by-Side</span>
            </button>
          </div>
        )}

        {/* Undo / Redo & Grid Lock */}
        <div className="flex items-center bg-slate-950/80 rounded-xl p-0.5 border border-slate-800 gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={historyLength === 0}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title={`Undo last change (${historyLength} available) [Ctrl+Z]`}
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={futureLength === 0}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title={`Redo change (${futureLength} available) [Ctrl+Y]`}
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <div className="w-[1px] h-3.5 bg-slate-800 mx-0.5" />

          <button
            type="button"
            onClick={() => onUpdateConfig({ isGridLocked: !config.isGridLocked })}
            className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 transition-all cursor-pointer ${
              config.isGridLocked
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title={config.isGridLocked ? 'Grid values & frame are LOCKED' : 'Grid values & frame unlocked'}
          >
            {config.isGridLocked ? <Lock className="w-3 h-3 text-slate-950" /> : <Unlock className="w-3 h-3 text-slate-400" />}
            <span>{config.isGridLocked ? 'Locked' : 'Lock'}</span>
          </button>
        </div>

          {/* Canvas Paper Size Selection Menu (A4 to A0) */}
          <div className="relative shrink-0">
            <button
              ref={paperButtonRef}
              type="button"
              onClick={handleTogglePaperMenu}
              className="px-2.5 py-1 rounded-xl text-xs font-mono font-bold bg-slate-950/80 hover:bg-slate-800 text-amber-300 border border-amber-500/40 flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              title="Select Canvas Size (A4 to A0)"
            >
              <Grid className="w-3.5 h-3.5 text-amber-400" />
              <span>{config.paperSize || 'A4'} Canvas</span>
              <span className="text-[10px] text-amber-400/80 font-normal hidden sm:inline">
                ({PAPER_SIZES.find((p) => p.id === (config.paperSize || 'A4'))?.gridDesc})
              </span>
              <ChevronDown className={`w-3 h-3 text-amber-400 transition-transform ${showPaperMenu ? 'rotate-180' : ''}`} />
            </button>

            {showPaperMenu &&
              createPortal(
                <div
                  ref={paperDropdownRef}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    top: `${paperMenuPos.top}px`,
                    left: `${paperMenuPos.left}px`,
                  }}
                  className="fixed w-56 bg-slate-900/98 border border-slate-700/90 rounded-2xl p-1.5 shadow-2xl z-[1000005] backdrop-blur-md animate-in fade-in zoom-in-95 duration-100 select-none"
                >
                  <div className="px-2.5 py-1 text-[10px] font-mono uppercase text-slate-400 font-bold border-b border-slate-800">
                    Canvas Paper Size
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {PAPER_SIZES.map((paper) => {
                      const isSelected = (config.paperSize || 'A4') === paper.id;
                      return (
                        <button
                          key={paper.id}
                          type="button"
                          onClick={() => {
                            onAutoCenterGrid(config.gridInterval, config.scaleRatio, paper.id);
                            setShowPaperMenu(false);
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-xl text-xs flex items-center justify-between font-mono transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-amber-500 text-slate-950 font-bold'
                              : 'text-slate-200 hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span>{paper.label}</span>
                            <span className={`text-[10px] ${isSelected ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                              {paper.gridDesc}
                            </span>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-slate-950 flex-shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>,
                document.body
              )}
          </div>

          <div className="w-[1px] h-4 bg-slate-800 mx-0.5" />

          {/* Studio Navigation View Dropdown (Shows the 7 views) */}
          <div className="relative shrink-0">
            <button
              ref={studioButtonRef}
              type="button"
              onClick={handleToggleStudioMenu}
              className="px-2.5 py-1 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center gap-1.5 transition-all cursor-pointer shadow-sm shadow-amber-500/20 active:scale-95"
              title="Switch Studio View (Plan Sheet, Titles & Info, Plan Table, Grid Setup, Roads, Diagram of Survey, Settings)"
            >
              <Layers className="w-3.5 h-3.5 text-slate-950" />
              <span>Studio: {STUDIO_VIEWS.find((v) => v.id === activeTab)?.label || 'Plan Sheet'}</span>
              {config.controlPoint && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-950 animate-pulse" />
              )}
              <ChevronDown className={`w-3 h-3 text-slate-950 transition-transform ${showStudioMenu ? 'rotate-180' : ''}`} />
            </button>

            {showStudioMenu &&
              createPortal(
                <div
                  ref={studioDropdownRef}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    top: `${studioMenuPos.top}px`,
                    left: `${studioMenuPos.left}px`,
                  }}
                  className="fixed w-60 bg-slate-900/98 backdrop-blur-xl border border-slate-700 rounded-2xl p-1.5 shadow-2xl z-[1000005] animate-in fade-in zoom-in-95 duration-100 space-y-1 select-none"
                >
                  <div className="px-2.5 py-1 text-[10px] font-mono uppercase text-slate-400 font-bold border-b border-slate-800 flex items-center justify-between">
                    <span>Studio Views</span>
                    <span className="text-amber-400 text-[9px]">7 Views</span>
                  </div>
                  {STUDIO_VIEWS.map((tab) => {
                    const isSelected = activeTab === tab.id;
                    const TabIcon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          setShowStudioMenu(false);
                        }}
                        className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                            : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <TabIcon className={`w-4 h-4 ${isSelected ? 'text-slate-950' : 'text-amber-400'}`} />
                          <span className="text-xs">{tab.label}</span>
                          {tab.id === 'roads' && config.roads && config.roads.length > 0 && (
                            <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold ${
                              isSelected ? 'bg-slate-900 text-amber-300' : 'bg-slate-800 text-amber-400'
                            }`}>
                              {config.roads.length}
                            </span>
                          )}
                          {tab.id === 'diagram' && config.controlPoint && (
                            <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold ${
                              isSelected ? 'bg-slate-900 text-emerald-300' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            }`}>
                              Active
                            </span>
                          )}
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-slate-950 flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>,
                document.body
              )}
          </div>

        {/* Select / Pan Tool Modes (stays on Row 2 with Studio & Canvas controls) */}
        {activeTab === 'preview' && (
          <div className="flex items-center bg-slate-950/90 p-0.5 rounded-lg border border-slate-800 gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setToolMode('select')}
              className={`px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                toolMode === 'select'
                  ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Select Mode: Select elements, move table, beacon labels"
            >
              <MousePointer className="w-3 h-3" />
              <span>Select</span>
            </button>
            <button
              type="button"
              onClick={() => setToolMode('pan')}
              className={`px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                toolMode === 'pan'
                  ? 'bg-cyan-500 text-slate-950 font-extrabold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Pan Mode: Click and drag anywhere on plan canvas"
            >
              <Hand className="w-3 h-3" />
              <span>Pan</span>
            </button>
          </div>
        )}
      </div>

      {/* Header Row 3: Remaining Canvas & Display Controls (Snap, Drag Frame, Grid Display Toggles, Zoom) */}
      {activeTab === 'preview' && (
        <div className="px-3 sm:px-4 py-1.5 bg-slate-900/80 flex flex-wrap items-center justify-between gap-2 relative z-20 select-none">
          <div className="flex flex-wrap items-center gap-1.5">

            {/* Snapping Toggle & Config Popover */}
            <div className="relative shrink-0">
              <div className="flex items-center bg-slate-950/90 border border-slate-800 rounded-lg p-0.5 gap-0.5">
                <button
                  type="button"
                  onClick={() => setSnapSettings((prev) => ({ ...prev, enabled: !prev.enabled }))}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                    snapSettings.enabled
                      ? 'bg-emerald-500 text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Toggle Smart Magnetic Snapping"
                >
                  <Magnet className={`w-3 h-3 ${snapSettings.enabled ? 'text-slate-950' : 'text-slate-500'}`} />
                  <span>Snap: {snapSettings.enabled ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  ref={snapButtonRef}
                  type="button"
                  onClick={handleToggleSnapPopover}
                  className={`p-1 rounded cursor-pointer transition-colors ${
                    showSnapPopover ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-amber-300'
                  }`}
                  title="Configure Snapping Targets"
                >
                  <Settings2 className="w-3 h-3" />
                </button>
              </div>

              {showSnapPopover &&
                createPortal(
                  <div
                    ref={snapDropdownRef}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      top: `${snapPopoverPos.top}px`,
                      left: `${snapPopoverPos.left}px`,
                    }}
                    className="fixed w-60 bg-slate-900/98 border border-slate-700/90 rounded-2xl p-2.5 shadow-2xl z-[1000005] backdrop-blur-md animate-in fade-in zoom-in-95 duration-100 select-none"
                  >
                    <div className="text-[10px] font-mono uppercase text-slate-400 font-bold border-b border-slate-800 pb-1 mb-1.5 flex items-center justify-between">
                      <span>Magnetic Snapping</span>
                      <span className="text-emerald-400">{snapSettings.enabled ? 'Active' : 'Disabled'}</span>
                    </div>
                    <div className="space-y-1">
                      {[
                        { key: 'endpoint', label: 'Endpoint', desc: 'Beacons & ends' },
                        { key: 'midpoint', label: 'Midpoint', desc: 'Segment centers' },
                        { key: 'center', label: 'Center', desc: 'Circular beacons' },
                        { key: 'intersection', label: 'Intersection', desc: 'Crossing lines' },
                        { key: 'perpendicular', label: 'Perpendicular', desc: 'Right angles' },
                        { key: 'grid', label: 'Grid Ticks', desc: '1,000 ft ticks' },
                        { key: 'nearest', label: 'Nearest', desc: 'Closest point' },
                      ].map((item) => {
                        const isChecked = Boolean(snapSettings[item.key as keyof SnapSettings]);
                        return (
                          <label
                            key={item.key}
                            className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-slate-800/80 cursor-pointer text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) =>
                                  setSnapSettings((prev) => ({ ...prev, [item.key]: e.target.checked }))
                                }
                                className="rounded border-slate-700 text-amber-500 focus:ring-0 cursor-pointer"
                              />
                              <span className={isChecked ? 'text-slate-200 font-medium' : 'text-slate-400'}>
                                {item.label}
                              </span>
                            </div>
                            <span className="text-[9px] text-slate-500">{item.desc}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>,
                  document.body
                )}
            </div>

            {/* Drag Layout Frame Button */}
            <button
              type="button"
              onMouseDown={config.isGridLocked ? undefined : onLayoutMouseDown}
              disabled={config.isGridLocked}
              className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all select-none flex items-center gap-1 shadow-sm shrink-0 ${
                config.isGridLocked
                  ? 'bg-slate-900/50 text-slate-500 border-slate-800 cursor-not-allowed opacity-60'
                  : draggingElement === 'layout'
                  ? 'bg-amber-500 text-slate-950 border-amber-300 font-extrabold cursor-grabbing'
                  : 'bg-slate-950 text-amber-300 border-amber-500/40 hover:bg-slate-800 cursor-grab'
              }`}
              title={config.isGridLocked ? 'Unlock grid to drag layout frame' : 'Click and drag to freely reposition layout frame'}
            >
              <Move className={`w-3 h-3 ${draggingElement === 'layout' ? 'animate-bounce text-slate-950' : 'text-amber-400'}`} />
              <span>{config.isGridLocked ? 'Frame Locked' : 'Drag Frame'}</span>
            </button>

            {/* Display Toggles: Lines, Values, Parcel Fill */}
            <div className="flex items-center gap-1 bg-slate-950/80 p-0.5 rounded-lg border border-slate-800 text-[11px] shrink-0">
              <button
                type="button"
                onClick={() => onUpdateConfig({ showGridLines: !config.showGridLines })}
                className={`px-1.5 py-0.5 rounded font-semibold transition-all cursor-pointer ${
                  config.showGridLines ? 'text-amber-300 bg-slate-800' : 'text-slate-500 hover:text-slate-300'
                }`}
                title="Grid Lines"
              >
                Lines: {config.showGridLines ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ showGridValues: !config.showGridValues })}
                className={`px-1.5 py-0.5 rounded font-semibold transition-all cursor-pointer ${
                  config.showGridValues ? 'text-cyan-300 bg-slate-800' : 'text-slate-500 hover:text-slate-300'
                }`}
                title="Grid Coordinate Values"
              >
                Values: {config.showGridValues ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ fillParcel: !config.fillParcel })}
                className={`px-1.5 py-0.5 rounded font-semibold transition-all cursor-pointer ${
                  config.fillParcel ? 'text-pink-300 bg-slate-800' : 'text-slate-500 hover:text-slate-300'
                }`}
                title="Parcel Interior Fill"
              >
                Fill: {config.fillParcel ? 'Pink' : 'None'}
              </button>
            </div>
          </div>

          {/* Zoom Controls & Reset */}
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5 gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewZoom((prev) => Math.max(0.15, prev - 0.1))}
              className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-3 h-3" />
            </button>
            <span className="text-[10px] font-mono font-bold text-amber-300 px-1 select-none min-w-[34px] text-center">
              {Math.round(previewZoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setPreviewZoom((prev) => Math.min(3.0, prev + 0.1))}
              className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewZoom(previewFitScale)}
              className="px-1.5 py-0.5 text-[10px] bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded font-semibold transition-colors cursor-pointer"
              title="Fit Complete Plan to Screen"
            >
              Fit
            </button>
            <button
              type="button"
              onClick={() => setPreviewZoom(1)}
              className="px-1.5 py-0.5 text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded font-semibold transition-colors cursor-pointer"
              title="100% Scale"
            >
              100%
            </button>
            <button
              type="button"
              onClick={onResetLabelOffsets}
              className="p-1 hover:bg-slate-800 text-amber-300 hover:text-amber-200 rounded cursor-pointer"
              title="Reset layout shift & zoom"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
