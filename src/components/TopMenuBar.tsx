import React, { useState, useRef, useEffect } from 'react';
import {
  Pencil,
  CircleDot,
  Waypoints,
  Pentagon,
  ChevronDown,
  Layers,
  Moon,
  Sun,
  EyeOff,
  Trash2,
  Crosshair,
  Maximize2,
  Minimize2,
  Plus,
  Minus,
  Copy,
  Check,
  Sliders,
  FileCheck,
  BoxSelect,
  Calculator,
  Ruler,
  MousePointer,
  Compass,
  Globe,
  Undo2,
  Redo2,
  FileSpreadsheet,
  BookOpen,
  GripVertical,
  GripHorizontal,
  Move,
  ArrowLeftRight,
  RotateCcw,
  Pin,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Edit3,
} from 'lucide-react';
import { AppSettings, BasemapStyle, DrawToolType, SourceFormat } from '../types';
import { useDraggable } from '../utils/useDraggable';

export type MenuBarItemId = 'drawing' | 'inquiry' | 'overlays' | 'style' | 'nav' | 'coords' | 'guide';

export const DEFAULT_MENU_BAR_ORDER: MenuBarItemId[] = [
  'drawing',
  'inquiry',
  'overlays',
  'style',
  'nav',
  'coords',
  'guide',
];

export const MENU_ITEM_META: Record<MenuBarItemId, { label: string; shortLabel: string }> = {
  drawing: { label: 'Drawing Suite', shortLabel: 'Draw' },
  inquiry: { label: 'Inquiry & Tools', shortLabel: 'Inquiry' },
  overlays: { label: 'Overlays & HUD', shortLabel: 'HUD' },
  style: { label: 'Map Style & Basemaps', shortLabel: 'Style' },
  nav: { label: 'Navigation Controls', shortLabel: 'Nav' },
  coords: { label: 'Live Coordinates', shortLabel: 'Coords' },
  guide: { label: 'User Guide', shortLabel: 'Guide' },
};

interface TopMenuBarProps {
  isVisible: boolean;
  onToggleVisibility: () => void;
  activeTab?: SourceFormat | 'inspector' | 'converter' | 'styling';
  onSelectTab?: (tab: SourceFormat | 'inspector' | 'converter' | 'styling') => void;
  isSidePanelOpen?: boolean;
  onToggleDataTable?: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onOpenUserGuide?: () => void;
  onOpenExportModal?: () => void;
  onOpenCadastralPlan?: () => void;
  onOpenSitePlanEntry?: () => void;
  onBackToCsvImport?: () => void;
  onNewProject: () => void;
  activeDrawTool?: DrawToolType;
  onSelectDrawTool?: (tool: DrawToolType) => void;
  onOpenInquirySuite?: (mode?: string) => void;
  isCoordToolOpen?: boolean;
  onToggleCoordTool?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  cursorPos?: { lat: number; lon: number; eastingFt: number; northingFt: number } | null;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onRecenter?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}

export const TopMenuBar: React.FC<TopMenuBarProps> = ({
  isVisible,
  onToggleVisibility,
  activeTab,
  onSelectTab,
  isSidePanelOpen,
  onToggleDataTable,
  settings,
  onUpdateSettings,
  onOpenUserGuide,
  onOpenCadastralPlan,
  onOpenSitePlanEntry,
  onBackToCsvImport,
  onNewProject,
  activeDrawTool = 'none',
  onSelectDrawTool,
  onOpenInquirySuite,
  isCoordToolOpen = false,
  onToggleCoordTool,
  isFullscreen = false,
  onToggleFullscreen,
  cursorPos,
  onZoomIn,
  onZoomOut,
  onRecenter,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
}) => {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Movable Menu Items State (v3.1.9)
  const [itemOrder, setItemOrder] = useState<MenuBarItemId[]>(() => {
    try {
      const saved = localStorage.getItem('ita_cadastral_studio_menubar_order');
      if (saved) {
        const parsed = JSON.parse(saved) as MenuBarItemId[];
        const valid = parsed.filter((id) => DEFAULT_MENU_BAR_ORDER.includes(id));
        DEFAULT_MENU_BAR_ORDER.forEach((id) => {
          if (!valid.includes(id)) valid.push(id);
        });
        return valid;
      }
    } catch {
      // fallback
    }
    return DEFAULT_MENU_BAR_ORDER;
  });

  const [draggedItemId, setDraggedItemId] = useState<MenuBarItemId | null>(null);
  const [dragOverItemId, setDragOverItemId] = useState<MenuBarItemId | null>(null);

  // Floating & Movable Menu Bar (v3.1.9)
  const [isFloatingBar, setIsFloatingBar] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ita_cadastral_studio_menubar_floating') === 'true';
    } catch {
      return false;
    }
  });

  const menuBarDrag = useDraggable({
    storageKey: 'ita_cadastral_studio_menubar_pos',
  });

  const saveOrder = (newOrder: MenuBarItemId[]) => {
    setItemOrder(newOrder);
    try {
      localStorage.setItem('ita_cadastral_studio_menubar_order', JSON.stringify(newOrder));
    } catch {
      // Ignore
    }
  };

  const handleItemDragStart = (e: React.DragEvent, id: MenuBarItemId) => {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedItemId(id);
  };

  const handleItemDragOver = (e: React.DragEvent, id: MenuBarItemId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverItemId !== id) {
      setDragOverItemId(id);
    }
  };

  const handleItemDrop = (e: React.DragEvent, targetId: MenuBarItemId) => {
    e.preventDefault();
    const sourceId = (e.dataTransfer.getData('text/plain') as MenuBarItemId) || draggedItemId;
    if (sourceId && sourceId !== targetId) {
      const newOrder = [...itemOrder];
      const sourceIdx = newOrder.indexOf(sourceId);
      const targetIdx = newOrder.indexOf(targetId);
      if (sourceIdx !== -1 && targetIdx !== -1) {
        newOrder.splice(sourceIdx, 1);
        newOrder.splice(targetIdx, 0, sourceId);
        saveOrder(newOrder);
      }
    }
    setDraggedItemId(null);
    setDragOverItemId(null);
  };

  const handleItemDragEnd = () => {
    setDraggedItemId(null);
    setDragOverItemId(null);
  };

  const moveItem = (id: MenuBarItemId, direction: 'left' | 'right') => {
    const index = itemOrder.indexOf(id);
    if (index === -1) return;
    const targetIndex = direction === 'left' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= itemOrder.length) return;
    const newOrder = [...itemOrder];
    const [removed] = newOrder.splice(index, 1);
    newOrder.splice(targetIndex, 0, removed);
    saveOrder(newOrder);
  };

  const resetItemOrder = () => {
    saveOrder(DEFAULT_MENU_BAR_ORDER);
  };

  const toggleFloatingBar = () => {
    const next = !isFloatingBar;
    setIsFloatingBar(next);
    try {
      localStorage.setItem('ita_cadastral_studio_menubar_floating', String(next));
    } catch {}
    if (!next) {
      menuBarDrag.resetPosition();
    }
  };

  const handleCopyCoordinates = () => {
    if (!cursorPos) return;
    const text = `Lat: ${cursorPos.lat}°, Lon: ${cursorPos.lon}°, E: ${cursorPos.eastingFt.toFixed(2)} ft, N: ${cursorPos.northingFt.toFixed(2)} ft (EPSG:2136)`;
    navigator.clipboard?.writeText(text);
    setCopiedCoords(true);
    setTimeout(() => setCopiedCoords(false), 1500);
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
        setIsCustomizeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const toggleDropdown = (e: React.MouseEvent, menuId: string) => {
    e.stopPropagation();
    setOpenDropdown((prev) => (prev === menuId ? null : menuId));
  };

  if (!isVisible) {
    return null;
  }

  const basemaps: { id: BasemapStyle; name: string }[] = [
    { id: 'carto-dark', name: 'CARTO Dark Matter' },
    { id: 'carto-light', name: 'CARTO Positron Light' },
    { id: 'osm', name: 'OpenStreetMap Standard' },
    { id: 'satellite', name: 'Esri World Imagery' },
    { id: 'topo', name: 'OpenTopoMap Topographic' },
  ];

  // Render Sub-components for Each Menu Item
  const renderDrawingSuite = () => (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={(e) => toggleDropdown(e, 'drawing')}
        className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
          activeDrawTool !== 'none'
            ? 'bg-purple-500/20 text-purple-300 border-purple-500/50 shadow-sm font-bold'
            : openDropdown === 'drawing'
            ? 'bg-slate-800 text-purple-300 border-purple-500/50 shadow-sm'
            : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border-slate-800'
        }`}
      >
        <Pencil className="w-3.5 h-3.5 text-purple-400" />
        <span>Drawing Suite</span>
        {activeDrawTool !== 'none' && (
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
        )}
        <ChevronDown className="w-3 h-3 text-slate-400" />
      </button>

      {openDropdown === 'drawing' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute top-full left-0 mt-1.5 w-64 max-w-[calc(100vw-1rem)] bg-slate-900 border border-slate-700/90 rounded-xl shadow-2xl p-1.5 z-[100] space-y-0.5 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md"
        >
          {onOpenSitePlanEntry && (
            <button
              onClick={() => {
                onOpenSitePlanEntry();
                setOpenDropdown(null);
              }}
              className="w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 mb-1"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-400" />
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <span>Site Plan Generator</span>
                  <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/30 text-amber-200 font-mono font-black">
                    PRIMARY
                  </span>
                </div>
                <div className="text-[10px] text-slate-300">Import CSV or enter Northings, Eastings, Label</div>
              </div>
            </button>
          )}

          <button
            onClick={() => {
              onSelectDrawTool?.(activeDrawTool === 'edit_points' ? 'none' : 'edit_points');
              setOpenDropdown(null);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeDrawTool === 'edit_points' ? 'bg-amber-500/20 text-amber-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
            }`}
          >
            <Edit3 className="w-4 h-4 text-amber-400" />
            <div>
              <div className="text-xs font-bold">Edit / Move Corners</div>
              <div className="text-[10px] text-slate-400">Drag corner pillars or click to edit coordinates</div>
            </div>
          </button>

          <button
            onClick={() => {
              onSelectDrawTool?.(activeDrawTool === 'measure_distance' ? 'none' : 'measure_distance');
              setOpenDropdown(null);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeDrawTool === 'measure_distance' ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
            }`}
          >
            <Ruler className="w-4 h-4 text-cyan-400" />
            <div>
              <div className="text-xs font-bold">Distance Measurement Tool</div>
              <div className="text-[10px] text-slate-400">Check distance &amp; bearing between pillars or points</div>
            </div>
          </button>

          <button
            onClick={() => {
              onSelectDrawTool?.(activeDrawTool === 'point' ? 'none' : 'point');
              setOpenDropdown(null);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeDrawTool === 'point' ? 'bg-amber-500/20 text-amber-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
            }`}
          >
            <CircleDot className="w-4 h-4 text-amber-400" />
            <div>
              <div className="text-xs font-bold">Point Marker Tool</div>
              <div className="text-[10px] text-slate-400">Click on map to place labeled points</div>
            </div>
          </button>

          <button
            onClick={() => {
              onSelectDrawTool?.(activeDrawTool === 'line' ? 'none' : 'line');
              setOpenDropdown(null);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeDrawTool === 'line' ? 'bg-blue-500/20 text-blue-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
            }`}
          >
            <Waypoints className="w-4 h-4 text-blue-400" />
            <div>
              <div className="text-xs font-bold">Line Transect Tool</div>
              <div className="text-[10px] text-slate-400">Vertex-by-vertex distance measurement</div>
            </div>
          </button>

          <button
            onClick={() => {
              onSelectDrawTool?.(activeDrawTool === 'polygon' ? 'none' : 'polygon');
              setOpenDropdown(null);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeDrawTool === 'polygon' ? 'bg-purple-500/20 text-purple-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
            }`}
          >
            <Pentagon className="w-4 h-4 text-purple-400" />
            <div>
              <div className="text-xs font-bold">Polygon Area Tool</div>
              <div className="text-[10px] text-slate-400">Auto-close polygon with color fill</div>
            </div>
          </button>

          <button
            onClick={() => {
              onSelectDrawTool?.(activeDrawTool === 'cadastral_box' ? 'none' : 'cadastral_box');
              setOpenDropdown(null);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeDrawTool === 'cadastral_box' ? 'bg-pink-500/20 text-pink-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
            }`}
          >
            <BoxSelect className="w-4 h-4 text-pink-400" />
            <div>
              <div className="text-xs font-bold">Draw 4-Corner Cadastral Box</div>
              <div className="text-[10px] text-slate-400">Click 4 corners around plot to generate sheet</div>
            </div>
          </button>

          <button
            onClick={() => {
              onSelectDrawTool?.(activeDrawTool === 'freehand' ? 'none' : 'freehand');
              setOpenDropdown(null);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeDrawTool === 'freehand' ? 'bg-indigo-500/20 text-indigo-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
            }`}
          >
            <Pencil className="w-4 h-4 text-indigo-400" />
            <div>
              <div className="text-xs font-bold">Freehand Sketch Pencil</div>
              <div className="text-[10px] text-slate-400">Drag mouse freely to draw shapes</div>
            </div>
          </button>

          <button
            onClick={() => {
              onToggleCoordTool?.();
              setOpenDropdown(null);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
              isCoordToolOpen ? 'bg-amber-500/20 text-amber-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
            }`}
          >
            <Crosshair className="w-4 h-4 text-amber-400" />
            <div>
              <div className="text-xs font-bold">Enter Coordinates</div>
              <div className="text-[10px] text-slate-400">Precise WGS84 / Ghana Grid coordinate entry</div>
            </div>
          </button>

          <div className="border-t border-slate-800 my-1" />

          {onOpenCadastralPlan && (
            <button
              onClick={() => {
                onOpenCadastralPlan();
                setOpenDropdown(null);
              }}
              className="w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-pink-500/20 text-pink-300 transition-colors cursor-pointer"
            >
              <FileCheck className="w-4 h-4 text-pink-400" />
              <div>
                <div className="text-xs font-bold">Generate Cadastral Plan Sheet</div>
                <div className="text-[10px] text-slate-400">Standard 4-Grid A4 Ghana Technical Guidelines format</div>
              </div>
            </button>
          )}

          <div className="border-t border-slate-800 my-1" />

          <button
            onClick={() => {
              onNewProject();
              setOpenDropdown(null);
            }}
            className="w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-red-500/20 text-red-300 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4 text-red-400" />
            <div>
              <div className="text-xs font-bold">Clear Canvas</div>
              <div className="text-[10px] text-slate-400">Reset map and remove all shapes</div>
            </div>
          </button>
        </div>
      )}
    </div>
  );

  const renderInquirySuite = () => (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={(e) => toggleDropdown(e, 'inquiry')}
        className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
          openDropdown === 'inquiry' || activeDrawTool === 'coord_extract' || activeDrawTool === 'measure_area' || activeDrawTool === 'measure_distance'
            ? 'bg-slate-800 text-amber-300 border-amber-500/50 shadow-sm font-bold'
            : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border-slate-800'
        }`}
      >
        <Calculator className="w-3.5 h-3.5 text-amber-400" />
        <span>Inquiry & Tools</span>
        <ChevronDown className="w-3 h-3 text-slate-400" />
      </button>

      {openDropdown === 'inquiry' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute top-full left-0 mt-1.5 w-72 max-w-[calc(100vw-1rem)] bg-slate-900 border border-slate-700/90 rounded-xl shadow-2xl p-1.5 z-[100] space-y-0.5 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md"
        >
          <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Data Import & COGO Tools</span>
            <span className="text-[9px] text-amber-400 font-mono">v3.3.7</span>
          </div>

          {/* CSV to Map */}
          <button
            onClick={() => {
              onSelectTab?.('csv');
              setOpenDropdown(null);
            }}
            className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-2.5 transition-colors cursor-pointer text-slate-200 hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                CSV to Map
                <span className="text-[8px] px-1 py-0.2 rounded bg-emerald-900/60 text-emerald-300 font-mono">Import</span>
              </div>
              <div className="text-[10px] text-slate-400">Import CSV coordinates & select A4-A0 plan size</div>
            </div>
          </button>

          {/* Coordinate Extraction Tool */}
          <button
            onClick={() => {
              onSelectDrawTool?.('coord_extract');
              onOpenInquirySuite?.('coordinate_probe');
              setOpenDropdown(null);
            }}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeDrawTool === 'coord_extract' ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40' : 'text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Crosshair className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <div className="font-semibold text-cyan-300 flex items-center gap-1.5">
                Coordinate Extraction Tool
                <span className="text-[8px] px-1 py-0.2 rounded bg-cyan-900/60 text-cyan-300 font-mono">Click Map</span>
              </div>
              <div className="text-[10px] text-slate-400">Probe building corners for Ghana Grid & Lat/Lon</div>
            </div>
          </button>

          {/* Interactive Area Measurement Tool */}
          <button
            onClick={() => {
              onSelectDrawTool?.('measure_area');
              onOpenInquirySuite?.('area_perimeter');
              setOpenDropdown(null);
            }}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeDrawTool === 'measure_area' ? 'bg-pink-500/20 text-pink-300 font-bold border border-pink-500/40' : 'text-slate-200 hover:bg-slate-800'
            }`}
          >
            <MousePointer className="w-4 h-4 text-pink-400 shrink-0" />
            <div>
              <div className="font-semibold text-pink-300 flex items-center gap-1.5">
                Area Calculation Tool
                <span className="text-[8px] px-1 py-0.2 rounded bg-pink-900/60 text-pink-300 font-mono">Arrow Precision</span>
              </div>
              <div className="text-[10px] text-slate-400">Point building corners, live area, Undo & Redo</div>
            </div>
          </button>

          {/* Interactive Map Distance Measurement Tool */}
          <button
            onClick={() => {
              onSelectDrawTool?.(activeDrawTool === 'measure_distance' ? 'none' : 'measure_distance');
              setOpenDropdown(null);
            }}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeDrawTool === 'measure_distance' ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40' : 'text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Ruler className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <div className="font-semibold text-cyan-300 flex items-center gap-1.5">
                Measure Distance on Map
                <span className="text-[8px] px-1 py-0.2 rounded bg-cyan-900/60 text-cyan-300 font-mono">Snap Pillars</span>
              </div>
              <div className="text-[10px] text-slate-400">Click corner pillars or any two points on map</div>
            </div>
          </button>

          <div className="border-t border-slate-800 my-1" />

          {/* Distance & Bearing (Inverse) */}
          <button
            onClick={() => {
              onOpenInquirySuite?.('distance_bearing');
              setOpenDropdown(null);
            }}
            className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <Ruler className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <div className="font-semibold">Distance & Bearing (Inverse)</div>
              <div className="text-[10px] text-slate-400">Forward/back azimuth, feet, meters, chains</div>
            </div>
          </button>

          {/* COGO Radiation */}
          <button
            onClick={() => {
              onOpenInquirySuite?.('cogo_radiation');
              setOpenDropdown(null);
            }}
            className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="font-semibold">COGO Radiation (DMS)</div>
              <div className="text-[10px] text-slate-400">Station coordinates from bearing & dist</div>
            </div>
          </button>

          {/* Coordinate Converter */}
          <button
            onClick={() => {
              onOpenInquirySuite?.('converter');
              setOpenDropdown(null);
            }}
            className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <Globe className="w-4 h-4 text-purple-400 shrink-0" />
            <div>
              <div className="font-semibold">Coordinate System Converter</div>
              <div className="text-[10px] text-slate-400">EPSG:2136 Ghana Grid ↔ WGS84</div>
            </div>
          </button>
        </div>
      )}
    </div>
  );

  const renderOverlaysHUD = () => (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={(e) => toggleDropdown(e, 'overlays')}
        className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
          openDropdown === 'overlays'
            ? 'bg-slate-800 text-cyan-400 border-cyan-500/50 shadow-sm'
            : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border-slate-800'
        }`}
        title="Toggle Map Grids, Inspectors, Navigation Buttons and Legend"
      >
        <Sliders className="w-3.5 h-3.5 text-cyan-400" />
        <span>Overlays & HUD</span>
        <ChevronDown className="w-3 h-3 text-slate-400" />
      </button>

      {openDropdown === 'overlays' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute top-full left-0 mt-1.5 w-72 max-w-[calc(100vw-1rem)] bg-slate-900 border border-slate-700/90 rounded-xl shadow-2xl p-2 z-[100] space-y-1 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md max-h-[80vh] overflow-y-auto"
        >
          <div className="px-2 py-0.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">HUD & Inspector Visibility</div>

          {/* Nav Bar Inspector Toggle */}
          <button
            onClick={() => onUpdateSettings({ showNavInspector: settings.showNavInspector === false })}
            className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
          >
            <div className="flex flex-col">
              <span className="font-semibold text-slate-100">Top Bar Live Inspector</span>
              <span className="text-[10px] text-slate-400">Live coordinates on navigation bar</span>
            </div>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
              settings.showNavInspector !== false ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-500'
            }`}>
              {settings.showNavInspector !== false ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* Canvas Inspector HUD Toggle */}
          <button
            onClick={() => onUpdateSettings({ showCanvasInspector: !settings.showCanvasInspector })}
            className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
          >
            <div className="flex flex-col">
              <span className="font-semibold text-slate-100">Canvas Inspector HUD</span>
              <span className="text-[10px] text-slate-400">Floating box at bottom-left</span>
            </div>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
              settings.showCanvasInspector ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-800 text-slate-500'
            }`}>
              {settings.showCanvasInspector ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* Canvas Controls Toggle */}
          <button
            onClick={() => onUpdateSettings({ showCanvasControls: !settings.showCanvasControls })}
            className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
          >
            <div className="flex flex-col">
              <span className="font-semibold text-slate-100">Canvas Zoom Controls</span>
              <span className="text-[10px] text-slate-400">Floating +/- buttons at top-right</span>
            </div>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
              settings.showCanvasControls ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40' : 'bg-slate-800 text-slate-500'
            }`}>
              {settings.showCanvasControls ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* Canvas Legend Toggle */}
          <button
            onClick={() => onUpdateSettings({ showCanvasLegend: settings.showCanvasLegend === false })}
            className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
          >
            <div className="flex flex-col">
              <span className="font-semibold text-slate-100">Canvas Map Legend</span>
              <span className="text-[10px] text-slate-400">Floating legend box at bottom-right</span>
            </div>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
              settings.showCanvasLegend !== false ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-500'
            }`}>
              {settings.showCanvasLegend !== false ? 'ON' : 'OFF'}
            </span>
          </button>

          <div className="border-t border-slate-800 my-1 pt-1">
            <div className="px-2 py-0.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Grid Lines</div>
          </div>

          {/* Geo Grid Lines Toggle */}
          <button
            onClick={() => onUpdateSettings({ showGeoGrid: !settings.showGeoGrid })}
            className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
          >
            <div className="flex flex-col">
              <span className="font-semibold text-slate-100">Geo Grid (Lat / Lon)</span>
              <span className="text-[10px] text-slate-400">WGS84 Degrees Graticule</span>
            </div>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
              settings.showGeoGrid ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'bg-slate-800 text-slate-500'
            }`}>
              {settings.showGeoGrid ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* Ghana National Grid Lines Toggle */}
          <button
            onClick={() => onUpdateSettings({ showGhanaGrid: !settings.showGhanaGrid })}
            className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
          >
            <div className="flex flex-col">
              <span className="font-semibold text-slate-100">Ghana National Grid</span>
              <span className="text-[10px] text-slate-400">EPSG:2136 (Feet E / N)</span>
            </div>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
              settings.showGhanaGrid ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-800 text-slate-500'
            }`}>
              {settings.showGhanaGrid ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* Permanent Point Labels Toggle */}
          <button
            onClick={() => onUpdateSettings({ showLabelsPermanent: !settings.showLabelsPermanent })}
            className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
          >
            <div className="flex flex-col">
              <span className="font-semibold text-slate-100">Permanent Point Labels</span>
              <span className="text-[10px] text-slate-400">Show names directly beside markers</span>
            </div>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
              settings.showLabelsPermanent ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40' : 'bg-slate-800 text-slate-500'
            }`}>
              {settings.showLabelsPermanent ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      )}
    </div>
  );

  const renderMapStyle = () => (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={(e) => toggleDropdown(e, 'style')}
        className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
          openDropdown === 'style'
            ? 'bg-slate-800 text-emerald-300 border-emerald-500/50 shadow-sm'
            : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border-slate-800'
        }`}
      >
        <Layers className="w-3.5 h-3.5 text-emerald-400" />
        <span>Map Style</span>
        <ChevronDown className="w-3 h-3 text-slate-400" />
      </button>

      {openDropdown === 'style' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute top-full left-0 mt-1.5 w-56 max-w-[calc(100vw-1rem)] bg-slate-900 border border-slate-700/90 rounded-xl shadow-2xl p-1.5 z-[100] space-y-0.5 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md"
        >
          <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Select Basemap Layer</div>
          {basemaps.map((bm) => (
            <button
              key={bm.id}
              onClick={() => {
                onUpdateSettings({ defaultBasemap: bm.id });
                setOpenDropdown(null);
              }}
              className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                settings.defaultBasemap === bm.id ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'hover:bg-slate-800 text-slate-300'
              }`}
            >
              <span>{bm.name}</span>
              {settings.defaultBasemap === bm.id && <span className="text-emerald-400">✓</span>}
            </button>
          ))}

          <div className="border-t border-slate-800 my-1" />

          <button
            onClick={() => {
              onUpdateSettings({ darkMode: !settings.darkMode });
              setOpenDropdown(null);
            }}
            className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              {settings.darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-400" />}
              <span>{settings.darkMode ? 'Light UI Mode' : 'Dark UI Mode'}</span>
            </div>
          </button>
        </div>
      )}
    </div>
  );

  const renderNavControls = () => (
    <div className="flex items-center bg-slate-950/80 border border-slate-800 rounded-lg p-0.5 gap-0.5 shrink-0">
      {onUndo && (
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="p-1.5 rounded-md hover:bg-slate-800 text-slate-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Undo last map action [Ctrl+Z]"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
      )}
      {onRedo && (
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className="p-1.5 rounded-md hover:bg-slate-800 text-slate-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Redo action [Ctrl+Y]"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>
      )}
      {(onUndo || onRedo) && <div className="w-[1px] h-3.5 bg-slate-800 mx-0.5" />}
      <button
        onClick={onZoomIn}
        className="p-1.5 rounded-md hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
        title="Zoom In (+)"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
      <button
        onClick={onZoomOut}
        className="p-1.5 rounded-md hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
        title="Zoom Out (-)"
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <button
        onClick={onRecenter}
        className="p-1.5 rounded-md hover:bg-slate-800 text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
        title="Recenter & Fit All Data Points"
      >
        <Compass className="w-3.5 h-3.5" />
      </button>
      {onToggleFullscreen && (
        <button
          onClick={onToggleFullscreen}
          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
            isFullscreen
              ? 'bg-amber-400 text-slate-950 font-bold'
              : 'hover:bg-slate-800 text-slate-300 hover:text-white'
          }`}
          title={isFullscreen ? 'Exit Full Screen' : 'Maximize Map Canvas to Full Screen'}
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      )}
    </div>
  );

  const renderCoordinatesInspector = () => {
    if (settings?.showNavInspector === false) return null;
    return (
      <div
        onClick={handleCopyCoordinates}
        className="hidden md:flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-950/90 border border-slate-800/90 hover:border-slate-700 text-[11px] font-mono text-slate-300 shadow-inner cursor-pointer transition-all shrink-0 max-w-lg"
        title="Click to copy live coordinates"
      >
        <Crosshair className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        {cursorPos ? (
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <div>
              <span className="text-slate-500">Lat: </span>
              <span className="text-slate-100 font-semibold">{cursorPos.lat}°</span>
            </div>
            <div>
              <span className="text-slate-500">Lon: </span>
              <span className="text-slate-100 font-semibold">{cursorPos.lon}°</span>
            </div>
            <div className="text-emerald-400 font-semibold border-l border-slate-800 pl-2">
              <span className="text-slate-500 font-normal">E: </span>
              {cursorPos.eastingFt.toLocaleString()} ft
            </div>
            <div className="text-emerald-400 font-semibold">
              <span className="text-slate-500 font-normal">N: </span>
              {cursorPos.northingFt.toLocaleString()} ft
            </div>
            {copiedCoords ? (
              <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-0.5 ml-1">
                <Check className="w-3 h-3" /> Copied
              </span>
            ) : (
              <Copy className="w-3 h-3 text-slate-500 hover:text-slate-300 ml-1" />
            )}
          </div>
        ) : (
          <span className="text-slate-500 text-[10px] italic">Hover map for live coordinates</span>
        )}
      </div>
    );
  };

  const renderUserGuide = () => {
    if (!onOpenUserGuide) return null;
    return (
      <button
        type="button"
        onClick={onOpenUserGuide}
        className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 hover:text-amber-200 transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 text-[11px] font-bold shadow-sm"
        title="Open Interactive User Guide & Feature Tutorials"
      >
        <BookOpen className="w-3.5 h-3.5 text-amber-400" />
        <span>User Guide</span>
      </button>
    );
  };

  const renderMenuItem = (id: MenuBarItemId) => {
    switch (id) {
      case 'drawing':
        return renderDrawingSuite();
      case 'inquiry':
        return renderInquirySuite();
      case 'overlays':
        return renderOverlaysHUD();
      case 'style':
        return renderMapStyle();
      case 'nav':
        return renderNavControls();
      case 'coords':
        return renderCoordinatesInspector();
      case 'guide':
        return renderUserGuide();
      default:
        return null;
    }
  };

  return (
    <div
      ref={(node) => {
        (menuRef as any).current = node;
        (menuBarDrag.elementRef as any).current = node;
      }}
      style={isFloatingBar ? menuBarDrag.draggableStyle : undefined}
      className={`no-print select-none text-xs ${
        isFloatingBar
          ? `fixed top-14 left-4 z-[100] max-w-[calc(100vw-32px)] bg-slate-900/95 backdrop-blur-xl border border-amber-500/60 rounded-2xl shadow-2xl p-2 animate-in fade-in zoom-in-95 duration-200 ${
              menuBarDrag.isDragging ? 'ring-2 ring-amber-400 shadow-amber-500/30' : ''
            }`
          : 'relative bg-slate-900 border-b border-slate-800 shadow-md z-50 w-full overflow-visible'
      }`}
    >
      {/* Floating Header Handle (only shown when floating) */}
      {isFloatingBar && (
        <div
          {...menuBarDrag.dragHandleProps}
          className="flex items-center justify-between px-2.5 py-1 mb-1.5 border-b border-slate-800/80 bg-slate-950/80 rounded-xl cursor-grab active:cursor-grabbing select-none"
          title="Click and drag to lift and position Menu Bar anywhere on screen"
        >
          <div className="flex items-center gap-1.5 text-amber-400 text-xs font-bold font-mono">
            <GripHorizontal className="w-3.5 h-3.5" />
            <span>ITA-Cadastral-Studio Menu Bar (v3.3.7)</span>
          </div>
          <div className="flex items-center gap-1.5" data-no-drag>
            {menuBarDrag.position && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  menuBarDrag.resetPosition();
                }}
                className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 text-[10px] flex items-center gap-1 cursor-pointer transition-colors"
                title="Reset position"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Pos</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleFloatingBar}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              title="Dock Menu Bar back to Top Header"
            >
              <Pin className="w-3 h-3 text-amber-400" />
              <span>Dock to Top</span>
            </button>
          </div>
        </div>
      )}

      {/* Navigation Bar Tool Container */}
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 gap-2 w-full flex-wrap sm:flex-nowrap overflow-visible">
        {/* Dynamic Movable Menu Items */}
        <div className="flex items-center gap-1.5 flex-wrap py-0.5 overflow-visible">
          {onBackToCsvImport && (
            <button
              type="button"
              onClick={onBackToCsvImport}
              className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 hover:text-cyan-100 border border-cyan-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm shrink-0 whitespace-nowrap"
              title="Return to CSV Import & Point Roles to edit coordinates, roles, or re-upload"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
              <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-400 hidden sm:inline" />
              <span>Back to CSV Import</span>
            </button>
          )}

          {onOpenCadastralPlan && (
            <button
              type="button"
              onClick={onOpenCadastralPlan}
              className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 border border-amber-300/70 text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm shrink-0 whitespace-nowrap"
              title="Generate Cadastral Site Plan sheet from the plotted GIS coordinates"
            >
              <FileCheck className="w-3.5 h-3.5 text-slate-950" />
              <span>Generate Site Plan</span>
            </button>
          )}

          {onOpenSitePlanEntry && (
            <button
              type="button"
              onClick={onOpenSitePlanEntry}
              className="px-2.5 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap bg-gradient-to-r from-amber-500/20 via-amber-950/40 to-slate-900 border-amber-500/60 text-amber-300 hover:text-white hover:border-amber-400 shadow-sm shrink-0"
              title="Cadastral Site Plan Generator (Primary Application): Import CSV or enter Northings, Eastings, Label"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span className="font-extrabold text-xs">Site Plan Generator</span>
              <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/30 text-amber-200 font-mono font-black hidden lg:inline">
                PRIMARY
              </span>
            </button>
          )}

          {onSelectDrawTool && (
            <>
              <button
                type="button"
                onClick={() => onSelectDrawTool(activeDrawTool === 'edit_points' ? 'none' : 'edit_points')}
                className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeDrawTool === 'edit_points'
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-extrabold shadow-sm'
                    : 'bg-slate-950/80 hover:bg-slate-800 text-amber-300 border-slate-800'
                }`}
                title="Edit or drag corner pillars and points directly on the GIS Map"
              >
                <Edit3 className={`w-3.5 h-3.5 ${activeDrawTool === 'edit_points' ? 'text-slate-950' : 'text-amber-400'}`} />
                <span>Edit Corners</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectDrawTool(activeDrawTool === 'measure_distance' ? 'none' : 'measure_distance')}
                className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeDrawTool === 'measure_distance'
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-extrabold shadow-sm'
                    : 'bg-slate-950/80 hover:bg-slate-800 text-cyan-300 border-slate-800'
                }`}
                title="Measure distance and bearing between corner pillars or any two points on the map"
              >
                <Ruler className={`w-3.5 h-3.5 ${activeDrawTool === 'measure_distance' ? 'text-slate-950' : 'text-cyan-400'}`} />
                <span>Measure Distance</span>
              </button>
            </>
          )}

          {itemOrder.map((itemId) => {
            if (itemId === 'coords' && settings?.showNavInspector === false) return null;
            if (itemId === 'guide' && !onOpenUserGuide) return null;

            return (
              <div
                key={itemId}
                onDragOver={(e) => handleItemDragOver(e, itemId)}
                onDrop={(e) => handleItemDrop(e, itemId)}
                className={`group relative flex items-center transition-all duration-150 rounded-lg shrink-0 ${
                  draggedItemId === itemId ? 'opacity-40 scale-95 ring-1 ring-amber-400 border border-dashed border-amber-400' : ''
                } ${
                  dragOverItemId === itemId && draggedItemId !== itemId
                    ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-slate-900 scale-105'
                    : ''
                }`}
                title={`Menu: ${MENU_ITEM_META[itemId]?.label || itemId}`}
              >
                {/* Drag Grip Handle */}
                <div
                  draggable
                  onDragStart={(e) => handleItemDragStart(e, itemId)}
                  onDragEnd={handleItemDragEnd}
                  className="opacity-40 group-hover:opacity-100 p-0.5 cursor-grab active:cursor-grabbing text-slate-500 hover:text-amber-400 transition-opacity"
                  title="Click & drag this handle to reorder on menu bar"
                >
                  <GripVertical className="w-2.5 h-3" />
                </div>

                {renderMenuItem(itemId)}
              </div>
            );
          })}
        </div>

        {/* Right Section: Move Items Popup, Float Bar Toggle, & Hide Bar */}
        <div className="flex items-center gap-1.5 shrink-0 ml-auto" data-no-drag>
          {/* Customize / Move Items Popover Toggle */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsCustomizeOpen((prev) => !prev);
              }}
              className={`px-2 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
                isCustomizeOpen
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                  : 'bg-slate-950/80 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800'
              }`}
              title="Customize order of movable menu bar items"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline text-[11px]">Move Items</span>
            </button>

            {/* Customize Popover */}
            {isCustomizeOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-full right-0 mt-1.5 w-72 bg-slate-900 border border-slate-700/90 rounded-xl shadow-2xl p-2.5 z-[120] space-y-2 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md"
              >
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-xs font-bold text-white">Movable Menu Items</span>
                  </div>
                  <span className="text-[10px] font-mono text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded border border-amber-500/30">
                    v3.3.7
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Drag items on the bar or use arrow buttons below to reorder:
                </p>

                <div className="space-y-1 max-h-56 overflow-y-auto">
                  {itemOrder.map((id, idx) => (
                    <div
                      key={id}
                      className="flex items-center justify-between px-2 py-1 rounded-lg bg-slate-950/80 border border-slate-800 text-xs text-slate-200"
                    >
                      <span className="font-semibold text-[11px]">{MENU_ITEM_META[id]?.label || id}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(id, 'left')}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 hover:text-white transition-colors cursor-pointer"
                          title="Move item left"
                        >
                          <ChevronLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === itemOrder.length - 1}
                          onClick={() => moveItem(id, 'right')}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 hover:text-white transition-colors cursor-pointer"
                          title="Move item right"
                        >
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={resetItemOrder}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-amber-200 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    title="Reset menu items to default order"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Order</span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleFloatingBar}
                    className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-bold flex items-center gap-1 border border-amber-500/40 transition-colors cursor-pointer"
                    title={isFloatingBar ? 'Dock bar back to top' : 'Lift menu bar into floating movable toolbar'}
                  >
                    {isFloatingBar ? <Pin className="w-3 h-3" /> : <Move className="w-3 h-3" />}
                    <span>{isFloatingBar ? 'Dock to Top' : 'Float Bar'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Floating Toolbar Toggle Button */}
          <button
            onClick={toggleFloatingBar}
            className={`px-2 py-1 rounded-lg border text-slate-400 hover:text-slate-200 transition-colors cursor-pointer shrink-0 flex items-center gap-1 ${
              isFloatingBar
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                : 'bg-slate-950 hover:bg-slate-800 border-slate-800'
            }`}
            title={isFloatingBar ? 'Dock Menu Bar to Top' : 'Lift & Float Menu Bar anywhere on screen'}
          >
            {isFloatingBar ? <Pin className="w-3.5 h-3.5 text-amber-400" /> : <Move className="w-3.5 h-3.5 text-amber-400" />}
            <span className="hidden sm:inline text-[11px] font-medium">
              {isFloatingBar ? 'Dock' : 'Float'}
            </span>
          </button>

          {/* Hide Menu Bar Control */}
          <button
            onClick={onToggleVisibility}
            className="px-2 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer shrink-0 flex items-center gap-1"
            title="Hide Menu Bar"
          >
            <EyeOff className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden sm:inline text-[11px] font-medium">Hide</span>
          </button>
        </div>
      </div>
    </div>
  );
};
