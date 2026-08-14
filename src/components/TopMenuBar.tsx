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
  Grid,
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
} from 'lucide-react';
import { AppSettings, BasemapStyle, SourceFormat } from '../types';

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
  onNewProject: () => void;
  activeDrawTool?: 'none' | 'point' | 'line' | 'polygon' | 'freehand';
  onSelectDrawTool?: (tool: 'none' | 'point' | 'line' | 'polygon' | 'freehand') => void;
  isCoordToolOpen?: boolean;
  onToggleCoordTool?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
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
  onNewProject,
  activeDrawTool = 'none',
  onSelectDrawTool,
  isCoordToolOpen = false,
  onToggleCoordTool,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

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
      className="bg-slate-900 border-b border-slate-800 px-3 py-1.5 z-30 flex items-center justify-between shadow-md text-xs select-none relative overflow-visible transition-all"
    >
      {/* Horizontal List of Categorized Dropdown Menus */}
      <div className="flex items-center gap-1.5 shrink-0 overflow-visible flex-wrap sm:flex-nowrap">
        {/* 1. Data & Import Menu */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('data')}
            className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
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
            <div className="absolute top-full left-0 mt-1 w-56 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-1.5 z-50 space-y-0.5 animate-in fade-in zoom-in-95 duration-150">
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
            className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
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
            <div className="absolute top-full left-0 mt-1 w-64 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-1.5 z-50 space-y-0.5 animate-in fade-in zoom-in-95 duration-150">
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
                  onSelectDrawTool?.(activeDrawTool === 'freehand' ? 'none' : 'freehand');
                  setOpenDropdown(null);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
                  activeDrawTool === 'freehand' ? 'bg-pink-500/20 text-pink-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
                }`}
              >
                <Pencil className="w-4 h-4 text-pink-400" />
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

        {/* 3. Ghana Grid & Coordinates Menu */}
        <div className="relative">
          <button
            onClick={() => toggleDropdown('grid')}
            className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              openDropdown === 'grid'
                ? 'bg-slate-800 text-yellow-300 border-yellow-500/50 shadow-sm'
                : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border-slate-800'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-yellow-400" />
            <span>Grid & Coordinates</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {openDropdown === 'grid' && (
            <div className="absolute top-full left-0 mt-1 w-64 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-1.5 z-50 space-y-0.5 animate-in fade-in zoom-in-95 duration-150">
              <button
                onClick={() => {
                  onSelectTab('ghana_grid');
                  setOpenDropdown(null);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
                  activeTab === 'ghana_grid' ? 'bg-yellow-500/20 text-yellow-300 font-bold' : 'hover:bg-slate-800 text-slate-200'
                }`}
              >
                <Compass className="w-4 h-4 text-yellow-400" />
                <div>
                  <div className="text-xs font-bold">Ghana Grid Converter</div>
                  <div className="text-[10px] text-slate-400">War Office EPSG:2136 transformation</div>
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
                  <div className="text-[10px] text-slate-400">Manual point, line & polygon coordinate dialog</div>
                </div>
              </button>

              {/* Grid Line Overlay Toggle */}
              <button
                onClick={() => {
                  onUpdateSettings({ showGridOverlay: !settings.showGridOverlay });
                }}
                className="w-full text-left px-3 py-2 rounded-lg flex items-center justify-between hover:bg-slate-800 text-slate-200 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Grid className="w-4 h-4 text-cyan-400" />
                  <div>
                    <div className="text-xs font-bold">Grid Line Overlay</div>
                    <div className="text-[10px] text-slate-400">Dynamic Lat/Lon map grid lines</div>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    settings.showGridOverlay ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {settings.showGridOverlay ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* 4. Enter Coordinates Standalone Button */}
        <button
          onClick={onToggleCoordTool}
          className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
            isCoordToolOpen
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm font-bold'
              : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border-slate-800'
          }`}
          title="Enter Point / Line / Polygon by Coordinates"
        >
          <Crosshair className="w-3.5 h-3.5 text-amber-400" />
          <span>Enter Coordinates</span>
        </button>

        {/* 5. Table Inspector Menu */}
        <button
          onClick={() => {
            if (onToggleDataTable) {
              onToggleDataTable();
            } else {
              onSelectTab('inspector');
            }
          }}
          className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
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
            className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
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
            <div className="absolute top-full left-0 mt-1 w-56 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-1.5 z-50 space-y-0.5 animate-in fade-in zoom-in-95 duration-150">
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

        {/* 7. Full Screen Toggle Button */}
        {onToggleFullscreen && (
          <button
            onClick={onToggleFullscreen}
            className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              isFullscreen
                ? 'bg-amber-400 text-slate-950 font-bold border-amber-300 shadow-sm'
                : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border-slate-800'
            }`}
            title={isFullscreen ? 'Exit Full Screen' : 'Full Screen Map Viewport'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5 text-amber-400" />}
            <span>{isFullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
          </button>
        )}

        {/* 8. Export Menu */}
        <button
          onClick={onOpenExportModal}
          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-emerald-400" />
          <span>Export Options</span>
        </button>
      </div>

      {/* Right Side: Hide Menu Bar Control */}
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

