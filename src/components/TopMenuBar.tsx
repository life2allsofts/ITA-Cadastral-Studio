import React, { useState, useRef, useEffect } from 'react';
import {
  Code,
  FileSpreadsheet,
  MapPin,
  Globe,
  Compass,
  Table,
  Pencil,
  CircleDot,
  Waypoints,
  Pentagon,
  Download,
  HelpCircle,
  Award,
  ChevronDown,
  Layers,
  Palette,
  Moon,
  Sun,
  Eye,
  EyeOff,
  Sparkles,
  FileCode,
  Code2,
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
} from 'lucide-react';
import { AppSettings, BasemapStyle, DrawToolType, SourceFormat } from '../types';

interface TopMenuBarProps {
  isVisible: boolean;
  onToggleVisibility: () => void;
  activeTab: SourceFormat | 'inspector' | 'converter' | 'styling';
  onSelectTab: (tab: SourceFormat | 'inspector' | 'converter' | 'styling') => void;
  isSidePanelOpen?: boolean;
  onToggleDataTable?: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onOpenUserGuide: () => void;
  onOpenExportModal: () => void;
  onOpenCadastralPlan?: () => void;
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
}

export const TopMenuBar: React.FC<TopMenuBarProps> = ({
  isVisible,
  onToggleVisibility,
  activeTab,
  onSelectTab,
  isSidePanelOpen = false,
  onToggleDataTable,
  settings,
  onUpdateSettings,
  onOpenUserGuide,
  onOpenExportModal,
  onOpenCadastralPlan,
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
}) => {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [copiedCoords, setCopiedCoords] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const handleCopyCoordinates = () => {
    if (!cursorPos) return;
    const text = `Lat: ${cursorPos.lat}°, Lon: ${cursorPos.lon}°, E: ${cursorPos.eastingFt.toFixed(2)} ft, N: ${cursorPos.northingFt.toFixed(2)} ft (EPSG:2136)`;
    navigator.clipboard?.writeText(text);
    setCopiedCoords(true);
    setTimeout(() => setCopiedCoords(false), 1500);
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleDropdown = (menuId: string) => {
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

  return (
    <div
      ref={menuRef}
      className="no-print bg-slate-900 border-b border-slate-800 px-2 sm:px-3 py-1.5 z-40 flex items-center justify-between shadow-md text-xs select-none relative transition-all gap-2 overflow-visible"
    >
      {/* Horizontal List of Categorized Dropdown Menus */}
      <div className="flex items-center gap-1.5 shrink-0 py-0.5 overflow-visible">
        {/* 1. Data & Import Menu */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('data')}
            className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              openDropdown === 'data'
                ? 'bg-slate-800 text-amber-400 border-amber-500/50 shadow-sm'
                : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border-slate-800'
            }`}
          >
            <Code className="w-3.5 h-3.5 text-amber-400" />
            <span>Data & Imports</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {openDropdown === 'data' && (
            <div className="absolute top-full left-0 mt-1 w-56 bg-slate-900/98 border border-slate-700/90 rounded-xl shadow-2xl p-1.5 z-[100] space-y-0.5 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md">
              <button
                onClick={() => {
                  onSelectTab('code');
                  setOpenDropdown(null);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
                  activeTab === 'code' ? 'bg-amber-500/20 text-amber-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
                }`}
              >
                <Code className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="text-xs font-bold">Python Code to Map</div>
                  <div className="text-[10px] text-slate-400">Matplotlib cluster script parsing</div>
                </div>
              </button>

              <button
                onClick={() => {
                  onSelectTab('csv');
                  setOpenDropdown(null);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
                  activeTab === 'csv' ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="text-xs font-bold">CSV Uploader</div>
                  <div className="text-[10px] text-slate-400">WGS84 & Ghana Grid CSV tables</div>
                </div>
              </button>

              <button
                onClick={() => {
                  onSelectTab('kml');
                  setOpenDropdown(null);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
                  activeTab === 'kml' ? 'bg-purple-500/20 text-purple-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
                }`}
              >
                <MapPin className="w-4 h-4 text-purple-400" />
                <div>
                  <div className="text-xs font-bold">KML/KMZ Importer</div>
                  <div className="text-[10px] text-slate-400">Google Earth placemarks & transects</div>
                </div>
              </button>

              <button
                onClick={() => {
                  onSelectTab('geojson');
                  setOpenDropdown(null);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
                  activeTab === 'geojson' ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
                }`}
              >
                <Globe className="w-4 h-4 text-cyan-400" />
                <div>
                  <div className="text-xs font-bold">GeoJSON Manager</div>
                  <div className="text-[10px] text-slate-400">FeatureCollections & geometries</div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* 2. Drawing Suite Menu */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('drawing')}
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
            <div className="absolute top-full left-0 mt-1 w-64 bg-slate-900/98 border border-slate-700/90 rounded-xl shadow-2xl p-1.5 z-[100] space-y-0.5 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md">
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
                    <div className="text-[10px] text-slate-400">Standard 4-Grid A4 Lands Commission format</div>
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

        {/* 3. Spatial Inquiry & Measurement Suite Menu */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('inquiry')}
            className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              openDropdown === 'inquiry' || activeDrawTool === 'coord_extract' || activeDrawTool === 'measure_area'
                ? 'bg-slate-800 text-amber-300 border-amber-500/50 shadow-sm font-bold'
                : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border-slate-800'
            }`}
          >
            <Calculator className="w-3.5 h-3.5 text-amber-400" />
            <span>Inquiry & Tools</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {openDropdown === 'inquiry' && (
            <div className="absolute top-full left-0 mt-1 w-72 bg-slate-900/98 border border-slate-700/90 rounded-xl shadow-2xl p-1.5 z-[100] space-y-0.5 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md">
              <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>Spatial Tools & COGO</span>
                <span className="text-[9px] text-amber-400 font-mono">v3.1.7</span>
              </div>

              {/* 1. Coordinate Extraction Tool */}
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

              {/* 2. Interactive Area Measurement Tool */}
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

              <div className="border-t border-slate-800 my-1" />

              {/* 3. Distance & Bearing (Inverse) */}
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

              {/* 4. COGO Radiation */}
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

              {/* 5. Coordinate Converter */}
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

        {/* 4. Overlays & HUD Visibility Dropdown */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('overlays')}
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
            <div className="absolute top-full left-0 mt-1 w-72 bg-slate-900/98 border border-slate-700/90 rounded-xl shadow-2xl p-2 z-[100] space-y-1 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md">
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
                onClick={() => onUpdateSettings({ showLabelsPermanent: !settings.showLabelsPermanent } as any)}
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

        {/* 5. Table Inspector Menu */}
        <button
          onClick={() => {
            if (onToggleDataTable) {
              onToggleDataTable();
            } else {
              onSelectTab('inspector');
            }
          }}
          className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            isSidePanelOpen && activeTab === 'inspector'
              ? 'bg-blue-500/20 text-blue-300 border-blue-500/50 shadow-sm font-bold ring-1 ring-blue-500/30'
              : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border-slate-800'
          }`}
          title={isSidePanelOpen && activeTab === 'inspector' ? 'Close Data Table' : 'Open Data Table'}
        >
          <Table className="w-3.5 h-3.5 text-blue-400" />
          <span>Data Table</span>
        </button>

        {/* 6. Map Style & Basemaps Menu */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('style')}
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
            <div className="absolute top-full left-0 mt-1 w-56 bg-slate-900/98 border border-slate-700/90 rounded-xl shadow-2xl p-1.5 z-[100] space-y-0.5 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md">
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

        {/* 7. Map Navigation Control Buttons (Zoom In, Zoom Out, Recenter, Fullscreen) */}
        <div className="flex items-center bg-slate-950/80 border border-slate-800 rounded-lg p-0.5 gap-0.5 shrink-0">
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
      </div>

      {/* Center/Right: Live Coordinates Inspector on Top Navigation Bar */}
      {settings.showNavInspector !== false && (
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
      )}

      {/* Far Right: Hide Menu Bar Control */}
      <button
        onClick={onToggleVisibility}
        className="px-2 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer shrink-0 flex items-center gap-1"
        title="Hide Menu Bar"
      >
        <EyeOff className="w-3.5 h-3.5 text-slate-400" />
        <span className="hidden sm:inline text-[11px] font-medium">Hide Bar</span>
      </button>
    </div>
  );
};
