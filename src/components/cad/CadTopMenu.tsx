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
  onClearCanvas: () => void;
  onSelectTab: (tab: 'project' | 'cogo' | 'styles' | 'subdivision' | 'elevation' | 'properties') => void;
  activeSideTab: string;
  isTerminalOpen: boolean;
  onToggleTerminal: () => void;
  paperSize: PaperSize;
  onSelectPaperSize: (size: PaperSize) => void;
  scaleRatio: number;
  onSelectScaleRatio: (scale: number) => void;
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
  onUndo,
  onRedo,
  onClearCanvas,
  onSelectTab,
  activeSideTab,
  isTerminalOpen,
  onToggleTerminal,
  paperSize,
  onSelectPaperSize,
  scaleRatio,
  onSelectScaleRatio,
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

  const tools: { id: CadToolType; label: string; icon: any; shortcut: string }[] = [
    { id: 'select', label: 'Select', icon: <BoxSelect className="w-3.5 h-3.5" />, shortcut: 'V' },
    { id: 'pan', label: 'Pan', icon: <Move className="w-3.5 h-3.5" />, shortcut: 'H' },
    { id: 'beacon', label: 'Beacon', icon: <CircleDot className="w-3.5 h-3.5 text-amber-400" />, shortcut: 'B' },
    { id: 'line', label: 'Line', icon: <Waypoints className="w-3.5 h-3.5 text-emerald-400" />, shortcut: 'L' },
    { id: 'polygon', label: 'Parcel', icon: <Pentagon className="w-3.5 h-3.5 text-pink-400" />, shortcut: 'P' },
    { id: 'offset', label: 'Setback', icon: <Layers className="w-3.5 h-3.5 text-cyan-400" />, shortcut: 'O' },
    { id: 'split', label: 'Subdivide', icon: <Split className="w-3.5 h-3.5 text-purple-400" />, shortcut: 'S' },
    { id: 'measure', label: 'Measure', icon: <Ruler className="w-3.5 h-3.5 text-yellow-400" />, shortcut: 'M' },
  ];

  return (
    <div
      ref={menuRef}
      className="bg-slate-900 border-b border-slate-800 px-3 py-1.5 z-40 flex items-center justify-between shadow-md text-xs select-none relative"
    >
      {/* Left: Project title & Categorized Menus */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {/* Project Name (Inline Editable) */}
        <div className="flex items-center gap-1.5 mr-2 bg-slate-950/80 px-2 py-1 rounded-lg border border-slate-800">
          <Award className="w-3.5 h-3.5 text-amber-400" />
          <input
            type="text"
            value={projectName}
            onChange={(e) => onUpdateProjectName(e.target.value)}
            className="bg-transparent font-bold text-xs text-slate-100 focus:outline-none focus:border-b focus:border-amber-400 w-32 sm:w-44"
            title="Click to rename project"
          />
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
                <span>New Survey Project</span>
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
                <span>Import AutoCAD DXF</span>
              </button>
              <div className="h-px bg-slate-800 my-1" />
              <button
                onClick={() => {
                  onExportDXF();
                  setOpenDropdown(null);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2 font-semibold text-cyan-300"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>Export DXF (AutoCAD / QGIS)</span>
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

        {/* 2. COGO & Traverse Menu */}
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

        {/* 3. Layout & Sheets Menu */}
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
            <div className="absolute top-full left-0 mt-1 w-60 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95">
              <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Paper Size
              </div>
              {(['A4_portrait', 'A4_landscape', 'A3_portrait', 'A3_landscape'] as PaperSize[]).map((size) => (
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
              {[1250, 2500, 5000].map((s) => (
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
                  onOpenInstantSitePlan();
                  setOpenDropdown(null);
                }}
                className="w-full text-left px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-slate-800 flex items-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Launch A4 Cadastral Modal</span>
              </button>
            </div>
          )}
        </div>

        {/* 4. Subdivision & Setbacks Menu */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('subdivision')}
            className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 transition-colors ${
              openDropdown === 'subdivision' ? 'bg-slate-800 text-amber-400' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <span>Subdivision & Setbacks</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {openDropdown === 'subdivision' && (
            <div className="absolute top-full left-0 mt-1 w-64 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95">
              <button
                onClick={() => {
                  onSelectTab('subdivision');
                  setOpenDropdown(null);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
              >
                <Split className="w-3.5 h-3.5 text-purple-400" />
                <div>
                  <div className="font-semibold">Parcel Slicing / Lot Division</div>
                  <div className="text-[10px] text-slate-400">Partition parcel into equal plots (e.g. 70×100 ft)</div>
                </div>
              </button>
              <button
                onClick={() => {
                  onSelectTab('subdivision');
                  setOpenDropdown(null);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
              >
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <div>
                  <div className="font-semibold">Road Buffer & Building Setback</div>
                  <div className="text-[10px] text-slate-400">Generate 50ft road right-of-way / side setbacks</div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* 5. Geodetic & Elevation Menu */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('geodetic')}
            className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 transition-colors ${
              openDropdown === 'geodetic' ? 'bg-slate-800 text-amber-400' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <span>Geodetic & Profile</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {openDropdown === 'geodetic' && (
            <div className="absolute top-full left-0 mt-1 w-64 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95">
              <button
                onClick={() => {
                  onSelectTab('elevation');
                  setOpenDropdown(null);
                }}
                className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
              >
                <Activity className="w-3.5 h-3.5 text-emerald-400" />
                <div>
                  <div className="font-semibold">Elevation Transect Cross-Section</div>
                  <div className="text-[10px] text-slate-400">Graph topography profile & slope analysis</div>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Center: CAD Toolbar Icons */}
      <div className="hidden lg:flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
        {tools.map((t) => (
          <button
            key={t.id}
            onClick={() => onSelectTool(t.id)}
            className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 transition-all ${
              activeTool === t.id
                ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title={`${t.label} (Hotkey: ${t.shortcut})`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Right: Snap toggle & Terminal button */}
      <div className="flex items-center gap-2">
        {/* Snap Mode Selector */}
        <div className="flex items-center gap-1 bg-slate-950/80 px-2 py-1 rounded-lg border border-slate-800 text-[11px]">
          <span className="text-slate-400 font-mono">Snap:</span>
          <select
            value={snapMode}
            onChange={(e) => onSelectSnapMode(e.target.value as SnapMode)}
            className="bg-transparent text-amber-400 font-bold focus:outline-none cursor-pointer"
          >
            <option value="none">None</option>
            <option value="grid">Grid (1000 ft)</option>
            <option value="beacon">Beacons</option>
            <option value="endpoint">Endpoints</option>
            <option value="all">All Snaps</option>
          </select>
        </div>

        {/* Terminal Toggle Button */}
        <button
          onClick={onToggleTerminal}
          className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 font-semibold transition-all ${
            isTerminalOpen
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm'
              : 'bg-slate-800 text-slate-400 hover:text-slate-200 border-slate-700'
          }`}
          title="Toggle Dockable Survey Console & Terminal"
        >
          <Terminal className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Terminal</span>
        </button>
      </div>
    </div>
  );
};
