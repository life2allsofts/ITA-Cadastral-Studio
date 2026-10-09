import React, { useState, useRef, useEffect } from 'react';
import {
  FileCode,
  FolderOpen,
  Save,
  Download,
  Printer,
  Undo2,
  Redo2,
  Trash2,
  Layers,
  Compass,
  FileSpreadsheet,
  Grid,
  ChevronDown,
  BoxSelect,
  Scissors,
  Split,
  Move,
  RotateCcw,
  Sparkles,
  Maximize2,
  Terminal,
  Activity,
  Award,
  CircleDot,
  Waypoints,
  Pentagon,
  Ruler,
  Eye,
  Check,
  Copy,
  ArrowUpRight,
  Maximize,
  Sliders,
  Frame,
  CheckSquare,
  Crosshair,
  Link,
  PanelLeft,
  PanelRight,
  Table,
  BookOpen,
} from 'lucide-react';
import {
  CadToolType,
  PaperSize,
  BeaconSymbology,
  SnapMode,
} from '../../types/cadSurveyTypes';

interface CadTopMenuProps {
  projectName: string;
  onUpdateProjectName: (name: string) => void;
  activeTool: CadToolType;
  onSelectTool: (tool: CadToolType) => void;
  snapMode: SnapMode;
  onSelectSnapMode: (mode: SnapMode) => void;
  onNewProject: () => void;
  onImportCSV: () => void;
  onImportDXF: () => void;
  onExportDXF: () => void;
  onExportPDF: () => void;
  onOpenInstantSitePlan: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onClearCanvas: () => void;
  onSelectTab: (tab: 'project' | 'cogo' | 'styles' | 'subdivision' | 'elevation' | 'properties') => void;
  activeSideTab: string;
  isTerminalOpen: boolean;
  onToggleTerminal: () => void;
  isLeftPanelOpen?: boolean;
  onToggleLeftPanel?: () => void;
  isRightScheduleOpen?: boolean;
  onToggleRightSchedule?: () => void;
  paperSize: PaperSize;
  onSelectPaperSize: (size: PaperSize) => void;
  scaleRatio: number;
  onSelectScaleRatio: (scale: number) => void;
  onStartFourCorner?: () => void;
  onFitExtents?: () => void;
  onLoadSampleData?: () => void;
  onOpenUserGuide?: () => void;
  showDimensions?: boolean;
  onToggleDimensions?: () => void;
}

export const CadTopMenu: React.FC<CadTopMenuProps> = ({
  projectName,
  onUpdateProjectName,
  activeTool,
  onSelectTool,
  snapMode,
  onSelectSnapMode,
  onNewProject,
  onImportCSV,
  onImportDXF,
  onExportDXF,
  onExportPDF,
  onOpenInstantSitePlan,
  onOpenUserGuide,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onClearCanvas,
  onSelectTab,
  activeSideTab,
  isTerminalOpen,
  onToggleTerminal,
  isLeftPanelOpen = false,
  onToggleLeftPanel,
  isRightScheduleOpen = false,
  onToggleRightSchedule,
  paperSize,
  onSelectPaperSize,
  scaleRatio,
  onSelectScaleRatio,
  onStartFourCorner,
  onFitExtents,
  onLoadSampleData,
  showDimensions = false,
  onToggleDimensions,
}) => {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleDropdown = (id: string) => {
    setOpenDropdown((prev) => (prev === id ? null : id));
  };

  const primaryTools: { id: CadToolType; label: string; icon: any; shortcut: string; color: string }[] = [
    { id: 'select', label: 'Select', icon: <BoxSelect className="w-3.5 h-3.5" />, shortcut: 'V', color: 'text-slate-200' },
    { id: 'pan', label: 'Pan', icon: <Move className="w-3.5 h-3.5" />, shortcut: 'H', color: 'text-slate-200' },
    { id: 'beacon', label: 'Beacon', icon: <CircleDot className="w-3.5 h-3.5 text-amber-400" />, shortcut: 'B', color: 'text-amber-400' },
    { id: 'line', label: 'Line', icon: <Waypoints className="w-3.5 h-3.5 text-emerald-400" />, shortcut: 'L', color: 'text-emerald-400' },
    { id: 'polygon', label: 'Parcel', icon: <Pentagon className="w-3.5 h-3.5 text-pink-400" />, shortcut: 'P', color: 'text-pink-400' },
  ];

  const editingTools: { id: CadToolType; label: string; icon: any; shortcut: string; color: string }[] = [
    { id: 'move', label: 'Move', icon: <Move className="w-3.5 h-3.5 text-amber-300" />, shortcut: 'M', color: 'text-amber-300' },
    { id: 'copy', label: 'Copy', icon: <Copy className="w-3.5 h-3.5 text-cyan-300" />, shortcut: 'C', color: 'text-cyan-300' },
    { id: 'rotate', label: 'Rotate', icon: <RotateCcw className="w-3.5 h-3.5 text-purple-300" />, shortcut: 'R', color: 'text-purple-300' },
    { id: 'trim', label: 'Trim', icon: <Scissors className="w-3.5 h-3.5 text-red-300" />, shortcut: 'TR', color: 'text-red-300' },
    { id: 'extend', label: 'Extend', icon: <ArrowUpRight className="w-3.5 h-3.5 text-emerald-300" />, shortcut: 'EX', color: 'text-emerald-300' },
    { id: 'offset', label: 'Offset', icon: <Layers className="w-3.5 h-3.5 text-cyan-400" />, shortcut: 'O', color: 'text-cyan-400' },
    { id: 'split', label: 'Split', icon: <Split className="w-3.5 h-3.5 text-purple-400" />, shortcut: 'SP', color: 'text-purple-400' },
    { id: 'join', label: 'Join', icon: <Link className="w-3.5 h-3.5 text-yellow-400" />, shortcut: 'J', color: 'text-yellow-400' },
    { id: 'measure', label: 'Measure', icon: <Ruler className="w-3.5 h-3.5 text-yellow-300" />, shortcut: 'D', color: 'text-yellow-300' },
    { id: 'four_corner', label: '4-Corner Frame', icon: <Frame className="w-3.5 h-3.5 text-pink-400" />, shortcut: 'F', color: 'text-pink-400' },
  ];

  return (
    <div
      ref={menuRef}
      className="bg-slate-900 border-b border-slate-800 px-3 py-1.5 z-40 flex flex-col gap-1.5 shadow-md text-xs select-none relative"
    >
      {/* Upper Row: Title, Menus, Paper Setup, Actions */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        {/* Left: Project Name & Categorized Menus */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Project Name (Inline Editable) */}
          <div className="flex items-center gap-1.5 mr-2 bg-slate-950/80 px-2.5 py-1 rounded-lg border border-slate-800">
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <input
              type="text"
              value={projectName}
              onChange={(e) => onUpdateProjectName(e.target.value)}
              className="bg-transparent font-bold text-xs text-slate-100 focus:outline-none focus:border-b focus:border-amber-400 w-32 sm:w-44"
              title="Click to rename project"
            />
            <span className="px-1.5 py-0.2 text-[9px] font-extrabold rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
              v3.2.9
            </span>
          </div>

          {/* 1. File Menu */}
          <div className="relative">
            <button
              onClick={() => toggleDropdown('file')}
              className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 transition-colors ${
                openDropdown === 'file' ? 'bg-slate-800 text-amber-400' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span>File</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {openDropdown === 'file' && (
              <div className="absolute top-full left-0 mt-1 w-56 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95">
                <button
                  onClick={() => {
                    onNewProject();
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                >
                  <FileCode className="w-3.5 h-3.5 text-amber-400" />
                  <span>New Survey Project (Origin 0,0,0)</span>
                </button>
                <button
                  onClick={() => {
                    onImportCSV();
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Import CSV Coordinates</span>
                </button>
                <button
                  onClick={() => {
                    onImportDXF();
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Import AutoCAD DXF / DWG</span>
                </button>
                {onLoadSampleData && (
                  <button
                    onClick={() => {
                      onLoadSampleData();
                      setOpenDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-amber-300 hover:bg-slate-800 flex items-center gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Load Sample Survey Data</span>
                  </button>
                )}
                <div className="h-px bg-slate-800 my-1" />
                <button
                  onClick={() => {
                    onExportDXF();
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2 font-semibold text-cyan-300"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Export DXF (AutoCAD R12)</span>
                </button>
                <button
                  onClick={() => {
                    onExportPDF();
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2 font-semibold text-emerald-300"
                >
                  <Printer className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Export Cadastral PDF / PNG</span>
                </button>
              </div>
            )}
          </div>

          {/* 2. Edit Menu */}
          <div className="relative">
            <button
              onClick={() => toggleDropdown('edit')}
              className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 transition-colors ${
                openDropdown === 'edit' ? 'bg-slate-800 text-amber-400' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span>Edit</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {openDropdown === 'edit' && (
              <div className="absolute top-full left-0 mt-1 w-56 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95">
                <button
                  onClick={() => {
                    if (onUndo) onUndo();
                    setOpenDropdown(null);
                  }}
                  disabled={!canUndo}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2 disabled:opacity-40"
                >
                  <Undo2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Undo (Ctrl+Z)</span>
                </button>
                <button
                  onClick={() => {
                    if (onRedo) onRedo();
                    setOpenDropdown(null);
                  }}
                  disabled={!canRedo}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2 disabled:opacity-40"
                >
                  <Redo2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Redo (Ctrl+Y)</span>
                </button>
                <div className="h-px bg-slate-800 my-1" />
                <button
                  onClick={() => {
                    onSelectTool('move');
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                >
                  <Move className="w-3.5 h-3.5 text-amber-400" />
                  <span>Move Tool</span>
                </button>
                <button
                  onClick={() => {
                    onSelectTool('copy');
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                >
                  <Copy className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Copy Tool</span>
                </button>
                <button
                  onClick={() => {
                    onSelectTool('rotate');
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-purple-400" />
                  <span>Rotate Tool</span>
                </button>
                <button
                  onClick={() => {
                    onSelectTool('trim');
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                >
                  <Scissors className="w-3.5 h-3.5 text-red-400" />
                  <span>Trim Tool</span>
                </button>
                <button
                  onClick={() => {
                    onSelectTool('extend');
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Extend Tool</span>
                </button>
                <div className="h-px bg-slate-800 my-1" />
                <button
                  onClick={() => {
                    onClearCanvas();
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/20 flex items-center gap-2"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All Canvas Objects</span>
                </button>
              </div>
            )}
          </div>

          {/* 3. View Menu */}
          <div className="relative">
            <button
              onClick={() => toggleDropdown('view')}
              className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 transition-colors ${
                openDropdown === 'view' ? 'bg-slate-800 text-amber-400' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span>View</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {openDropdown === 'view' && (
              <div className="absolute top-full left-0 mt-1 w-56 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95">
                <button
                  onClick={() => {
                    if (onFitExtents) onFitExtents();
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-cyan-300 hover:bg-slate-800 flex items-center gap-2 font-bold"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Zoom to Fit (All Objects)</span>
                </button>
                {onToggleDimensions && (
                  <button
                    onClick={() => {
                      onToggleDimensions();
                      setOpenDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                  >
                    <Ruler className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{showDimensions ? 'Hide Line Dimensions / Bearings' : 'Show Line Dimensions / Bearings'}</span>
                  </button>
                )}
                {onLoadSampleData && (
                  <button
                    onClick={() => {
                      onLoadSampleData();
                      setOpenDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-amber-300 hover:bg-slate-800 flex items-center gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Show Sample Data</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 3. COGO & Traverse Menu */}
          <div className="relative">
            <button
              onClick={() => toggleDropdown('cogo')}
              className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 transition-colors ${
                openDropdown === 'cogo' ? 'bg-slate-800 text-amber-400' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span>COGO & Survey</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {openDropdown === 'cogo' && (
              <div className="absolute top-full left-0 mt-1 w-64 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95">
                <button
                  onClick={() => {
                    onSelectTab('cogo');
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                >
                  <Compass className="w-3.5 h-3.5 text-amber-400" />
                  <div>
                    <div className="font-semibold">Bearing-Distance Radiation</div>
                    <div className="text-[10px] text-slate-400">Compute traverse station from DMS & distance</div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    onSelectTab('cogo');
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                  <div>
                    <div className="font-semibold">Bowditch Loop Closure</div>
                    <div className="text-[10px] text-slate-400">Compass rule misclosure & precision ratio</div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    onSelectTab('cogo');
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                >
                  <Ruler className="w-3.5 h-3.5 text-cyan-400" />
                  <div>
                    <div className="font-semibold">Inverse Calculations</div>
                    <div className="text-[10px] text-slate-400">Forward/reverse bearing & true distance</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* 4. Layout & Sheets Menu */}
          <div className="relative">
            <button
              onClick={() => toggleDropdown('layout')}
              className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 transition-colors ${
                openDropdown === 'layout' ? 'bg-slate-800 text-amber-400' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span>Layout & Sheets</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {openDropdown === 'layout' && (
              <div className="absolute top-full left-0 mt-1 w-64 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95">
                <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Paper Size
                </div>
                {(['A4_portrait', 'A4_landscape', 'A3_portrait', 'A3_landscape', 'A2_landscape', 'A1_landscape', 'Letter', 'Custom'] as PaperSize[]).map((size) => (
                  <button
                    key={size}
                    onClick={() => {
                      onSelectPaperSize(size);
                      setOpenDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center justify-between"
                  >
                    <span>{size.replace('_', ' ').toUpperCase()}</span>
                    {paperSize === size && <Check className="w-3.5 h-3.5 text-amber-400" />}
                  </button>
                ))}
                <div className="h-px bg-slate-800 my-1" />
                <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Cadastral Scale
                </div>
                {[500, 1250, 2500, 5000, 10000].map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      onSelectScaleRatio(s);
                      setOpenDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center justify-between"
                  >
                    <span>Scale 1 : {s}</span>
                    {scaleRatio === s && <Check className="w-3.5 h-3.5 text-amber-400" />}
                  </button>
                ))}
                <div className="h-px bg-slate-800 my-1" />
                <button
                  onClick={() => {
                    onSelectTool('four_corner');
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs font-bold text-cyan-300 hover:bg-slate-800 flex items-center gap-2"
                >
                  <Frame className="w-3.5 h-3.5 text-cyan-400" />
                  <span>4-Corner Interactive Frame Tool</span>
                </button>
                <button
                  onClick={() => {
                    onOpenInstantSitePlan();
                    setOpenDropdown(null);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-slate-800 flex items-center gap-2"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Launch Official Site Plan Modal</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Undo/Redo, Snap Selector, Terminal Toggle */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Undo / Redo */}
          <div className="flex items-center gap-1 bg-slate-950/80 p-0.5 rounded-lg border border-slate-800">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className="p-1 rounded hover:bg-slate-800 text-slate-300 disabled:opacity-30"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onRedo}
              disabled={!canRedo}
              className="p-1 rounded hover:bg-slate-800 text-slate-300 disabled:opacity-30"
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Snap Mode Selector */}
          <div className="flex items-center gap-1.5 bg-slate-950/80 px-2 py-1 rounded-lg border border-slate-800 text-[11px]">
            <Crosshair className="w-3 h-3 text-amber-400" />
            <span className="text-slate-400 font-mono">Snap:</span>
            <select
              value={snapMode}
              onChange={(e) => onSelectSnapMode(e.target.value as SnapMode)}
              className="bg-transparent text-amber-400 font-bold focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-slate-900 text-white">All (OSNAP + Grid + Polar)</option>
              <option value="grid" className="bg-slate-900 text-white">Grid Only</option>
              <option value="endpoint" className="bg-slate-900 text-white">Endpoint Only</option>
              <option value="midpoint" className="bg-slate-900 text-white">Midpoint Only</option>
              <option value="intersection" className="bg-slate-900 text-white">Intersection Only</option>
              <option value="polar_angle" className="bg-slate-900 text-white">Polar (45° Angle)</option>
              <option value="none" className="bg-slate-900 text-white">None (Freehand)</option>
            </select>
          </div>

          {/* Direct Zoom to Fit Extents Button */}
          {onFitExtents && (
            <button
              onClick={onFitExtents}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 flex items-center gap-1.5 font-bold transition-all shadow-sm cursor-pointer"
              title="Zoom to Fit Extents (Fit all survey beacons, lines, and annotations on canvas)"
            >
              <Maximize2 className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Zoom to Fit</span>
            </button>
          )}

          {/* Line Dimensions / Bearings Quick Toggle Button */}
          {onToggleDimensions && (
            <button
              onClick={onToggleDimensions}
              className={`px-2 py-1 rounded-lg border flex items-center gap-1 font-semibold transition-all text-xs cursor-pointer ${
                showDimensions
                  ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60 shadow-sm'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
              title={showDimensions ? 'Line Dimensions: ON (Showing bearings & distances on boundary lines. Click to hide)' : 'Line Dimensions: OFF (Clean CAD view without badges. Click to show bearings & distances)'}
            >
              <Ruler className="w-3 h-3 text-cyan-400" />
              <span className="hidden md:inline">{showDimensions ? 'Dims: ON' : 'Dims: OFF'}</span>
            </button>
          )}

          {/* Show Sample Data Button */}
          {onLoadSampleData && (
            <button
              onClick={onLoadSampleData}
              className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 flex items-center gap-1 font-semibold transition-all text-xs cursor-pointer"
              title="Load sample Ghana Grid cadastral parcel (New Ningo, Greater Accra)"
            >
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span className="hidden md:inline">Sample Data</span>
            </button>
          )}

          {/* Left Panel Toggle Button */}
          {onToggleLeftPanel && (
            <button
              onClick={onToggleLeftPanel}
              className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 font-semibold transition-all ${
                isLeftPanelOpen
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
              title="Toggle Left Explorer & COGO Tools Panel"
            >
              <PanelLeft className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Tools & COGO</span>
            </button>
          )}

          {/* Right Schedule Toggle Button */}
          {onToggleRightSchedule && (
            <button
              onClick={onToggleRightSchedule}
              className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 font-semibold transition-all ${
                isRightScheduleOpen
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-sm'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
              title="Toggle Right Boundary Schedule & Parcel Computation"
            >
              <PanelRight className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Schedule</span>
            </button>
          )}

          {/* Terminal Toggle Button */}
          <button
            onClick={onToggleTerminal}
            className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 font-semibold transition-all ${
              isTerminalOpen
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200 border-slate-700'
            }`}
            title="Toggle Movable & Resizable Command Terminal"
          >
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Terminal</span>
          </button>

          {/* User Guide Button in CAD Mode */}
          {onOpenUserGuide && (
            <button
              onClick={onOpenUserGuide}
              className="px-2.5 py-1 rounded-lg border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 hover:text-amber-200 flex items-center gap-1.5 font-bold transition-all cursor-pointer shadow-sm text-xs"
              title="Open Interactive User Guide & Feature Tutorials"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">User Guide</span>
            </button>
          )}
        </div>
      </div>

      {/* Lower Row: Visual Toolbar Ribbon with Tool Icons */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5 border-t border-slate-800/80">
        {/* Drawing Tools Group */}
        <div className="flex items-center gap-0.5 bg-slate-950/90 p-0.5 rounded-xl border border-slate-800">
          {primaryTools.map((t) => (
            <button
              key={t.id}
              onClick={() => onSelectTool(t.id)}
              className={`px-2 py-1 rounded-lg font-bold flex items-center gap-1 transition-all ${
                activeTool === t.id
                  ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
              title={`${t.label} (Hotkey: ${t.shortcut})`}
            >
              {t.icon}
              <span className="text-[11px]">{t.label}</span>
            </button>
          ))}
        </div>

        <div className="h-4 w-px bg-slate-800" />

        {/* Editing Tools Group */}
        <div className="flex items-center gap-0.5 bg-slate-950/90 p-0.5 rounded-xl border border-slate-800">
          {editingTools.map((t) => (
            <button
              key={t.id}
              onClick={() => onSelectTool(t.id)}
              className={`px-2 py-1 rounded-lg font-bold flex items-center gap-1 transition-all ${
                activeTool === t.id
                  ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
              title={`${t.label} Tool (Hotkey: ${t.shortcut})`}
            >
              {t.icon}
              <span className="text-[11px]">{t.label}</span>
            </button>
          ))}
        </div>

        <div className="h-4 w-px bg-slate-800" />

        {/* Quick Inspector & Extents View */}
        <div className="flex items-center gap-1 bg-slate-950/90 p-0.5 rounded-xl border border-slate-800">
          <button
            onClick={() => onSelectTab('properties')}
            className={`px-2 py-1 rounded-lg font-semibold flex items-center gap-1 transition-all ${
              activeSideTab === 'properties' ? 'bg-pink-500/20 text-pink-300 border border-pink-500/40' : 'text-slate-300 hover:bg-slate-800'
            }`}
            title="Inspect Object Properties"
          >
            <Sliders className="w-3.5 h-3.5 text-pink-400" />
            <span className="text-[11px]">Properties</span>
          </button>
        </div>
      </div>
    </div>
  );
};
