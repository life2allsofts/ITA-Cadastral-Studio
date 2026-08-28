import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  MapPin,
  Sparkles,
  BookOpen,
  Download,
  Moon,
  Sun,
  Layers,
  Compass,
  HelpCircle,
  DraftingCompass,
  Map as MapIcon,
  Ruler,
  Calculator,
  ChevronDown,
  Globe,
  Waypoints,
  Pentagon,
  Crosshair,
  MousePointer,
} from 'lucide-react';
import { MapDataset, AppSettings, DrawToolType } from '../types';

interface HeaderProps {
  dataset: MapDataset;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onToggleLeftMenu: () => void;
  onToggleRightMenu: () => void;
  onOpenUserGuide: () => void;
  onOpenExportModal: () => void;
  onForgeMap: () => void;
  isTopMenuBarVisible?: boolean;
  onToggleTopMenuBar?: () => void;
  appMode?: 'gis' | 'cad';
  onToggleAppMode?: (mode: 'gis' | 'cad') => void;
  onOpenInquirySuite?: (mode?: string) => void;
  isInquiryOpen?: boolean;
  activeDrawTool?: DrawToolType;
  onSelectDrawTool?: (tool: DrawToolType) => void;
}

export const Header: React.FC<HeaderProps> = ({
  dataset,
  settings,
  onUpdateSettings,
  onToggleLeftMenu,
  onToggleRightMenu,
  onOpenUserGuide,
  onOpenExportModal,
  onForgeMap,
  isTopMenuBarVisible = true,
  onToggleTopMenuBar,
  appMode = 'gis',
  onToggleAppMode,
  onOpenInquirySuite,
  isInquiryOpen = false,
  activeDrawTool = 'none',
  onSelectDrawTool,
}) => {
  const [isInquiryDropdownOpen, setIsInquiryDropdownOpen] = useState(false);
  const inquiryMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (inquiryMenuRef.current && !inquiryMenuRef.current.contains(e.target as Node)) {
        setIsInquiryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 h-12 bg-slate-900/98 backdrop-blur border-b border-slate-800 px-2 sm:px-3 flex items-center justify-between text-slate-100 shadow-md">
      {/* Left section: Hamburger Menu 1 + Brand Logo + Mode Switch */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {appMode === 'gis' && (
          <button
            onClick={onToggleLeftMenu}
            id="btn-toggle-left-menu"
            aria-label="Workspace & Features Menu"
            title="Workspace & Data Features (Left Menu)"
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700/80 transition-all focus:outline-none focus:ring-1 focus:ring-amber-500/50 flex items-center gap-1 group"
          >
            <Menu className="w-4 h-4 text-amber-400 group-hover:scale-105 transition-transform" />
            <span className="hidden md:inline text-[11px] font-semibold text-slate-300">Features</span>
          </button>
        )}

        <div className="flex items-center gap-1.5 pl-0.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-500 via-amber-400 to-emerald-500 p-0.5 shadow-sm shadow-amber-500/10">
            <div className="w-full h-full bg-slate-950 rounded-[5px] flex items-center justify-center">
              <Compass className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            </div>
          </div>
          <div className="flex items-center gap-1">
            <h1 className="font-black text-sm tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
              MapForge
            </h1>
            <span className="px-1.5 py-0.2 text-[9px] font-extrabold rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
              v3.1.6
            </span>
            <span className="px-1 py-0.2 text-[8px] font-bold rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-mono hidden xl:inline-block">
              EPSG:2136
            </span>
          </div>
        </div>

        {/* Workspace Mode Switcher (GIS Map vs Cadastral Studio CAD) */}
        {onToggleAppMode && (
          <div className="ml-1 sm:ml-2 flex items-center bg-slate-950/90 p-0.5 rounded-lg border border-slate-800 text-[11px] font-bold">
            <button
              onClick={() => onToggleAppMode('gis')}
              className={`px-2 py-0.5 rounded-md flex items-center gap-1 transition-all ${
                appMode === 'gis'
                  ? 'bg-slate-800 text-amber-400 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="GIS Leaflet Interactive Map Mode"
            >
              <MapIcon className="w-3 h-3" />
              <span className="hidden sm:inline">GIS Map</span>
            </button>
            <button
              onClick={() => onToggleAppMode('cad')}
              className={`px-2 py-0.5 rounded-md flex items-center gap-1 transition-all ${
                appMode === 'cad'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-extrabold'
                  : 'text-slate-400 hover:text-amber-400'
              }`}
              title="Cadastral Plan Studio v3.1.6 CAD Surveying Environment"
            >
              <DraftingCompass className="w-3 h-3" />
              <span className="hidden sm:inline">Cadastral Studio</span>
              <span className="text-[8px] px-1 py-0.1 rounded bg-amber-950 text-amber-300 font-mono sm:hidden">
                CAD
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Middle section: Active Dataset Badge + GIS Inquiry & Tools Quick Bar */}
      {appMode === 'gis' && (
        <div className="hidden md:flex items-center gap-2">
          {/* Main Navigation Inquiry & Tools Dropdown / Launcher */}
          {onOpenInquirySuite && (
            <div ref={inquiryMenuRef} className="relative">
              <button
                onClick={() => onOpenInquirySuite()}
                id="btn-inquiry-tools-nav"
                className={`px-2.5 py-1 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm ${
                  isInquiryOpen || activeDrawTool === 'coord_extract' || activeDrawTool === 'measure_area'
                    ? 'bg-amber-500 text-slate-950 shadow-amber-500/20'
                    : 'bg-slate-800/90 hover:bg-slate-700 text-amber-300 border border-amber-500/40 hover:text-amber-200'
                }`}
                title="Open GIS Spatial Inquiry & COGO Measurement Suite"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span className="text-[11px]">Inquiry & Tools</span>
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsInquiryDropdownOpen(!isInquiryDropdownOpen);
                  }}
                  className="p-0.5 hover:bg-black/20 rounded"
                >
                  <ChevronDown className="w-3 h-3 opacity-75" />
                </span>
              </button>

              {/* Inquiry Quick Tools Dropdown */}
              {isInquiryDropdownOpen && (
                <div className="absolute top-full left-0 mt-1.5 w-72 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 space-y-0.5">
                  <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                    <span>GIS Spatial Tools</span>
                    <span className="text-[9px] text-amber-400 font-mono">v3.1.6</span>
                  </div>

                  {/* 1. Coordinate Extraction Tool */}
                  <button
                    onClick={() => {
                      onSelectDrawTool?.('coord_extract');
                      onOpenInquirySuite?.('coordinate_probe');
                      setIsInquiryDropdownOpen(false);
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
                      <div className="text-[10px] text-slate-400">Click building corner to probe Ghana Grid & Lat/Lon</div>
                    </div>
                  </button>

                  {/* 2. Interactive Area Measurement Tool */}
                  <button
                    onClick={() => {
                      onSelectDrawTool?.('measure_area');
                      onOpenInquirySuite?.('area_perimeter');
                      setIsInquiryDropdownOpen(false);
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
                      <div className="text-[10px] text-slate-400">Point exact building corners, live area, Undo & Redo</div>
                    </div>
                  </button>

                  <div className="border-t border-slate-800 my-1" />

                  {/* 3. Distance & Bearing (Inverse) */}
                  <button
                    onClick={() => {
                      onOpenInquirySuite('distance_bearing');
                      setIsInquiryDropdownOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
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
                      onOpenInquirySuite('cogo_radiation');
                      setIsInquiryDropdownOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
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
                      onOpenInquirySuite('converter');
                      setIsInquiryDropdownOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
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
          )}

          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-800/60 border border-slate-700/60 text-[11px]">
            <MapPin className="w-3 h-3 text-emerald-400" />
            <span className="text-slate-400">Active:</span>
            <span className="font-semibold text-slate-200 truncate max-w-[120px]">{dataset.title}</span>
            <span className="px-1 py-0.2 rounded text-[9px] font-mono bg-slate-700/80 text-slate-300 uppercase">
              {dataset.points.length} pts
            </span>
          </div>
        </div>
      )}

      {/* Right section: Quick actions + Dark mode + Hamburger Menu 2 */}
      <div className="flex items-center gap-1 sm:gap-1.5">
        {/* Mobile/Compact Inquiry & Tools Button */}
        {appMode === 'gis' && onOpenInquirySuite && (
          <button
            onClick={() => onOpenInquirySuite()}
            id="btn-inquiry-tools-mobile"
            className={`md:hidden p-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              isInquiryOpen || activeDrawTool === 'coord_extract' || activeDrawTool === 'measure_area'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-amber-400 border border-amber-500/40'
            }`}
            title="Inquiry & Measurement Tools"
          >
            <Calculator className="w-3.5 h-3.5" />
          </button>
        )}

        {appMode === 'gis' && onToggleTopMenuBar && (
          <button
            onClick={onToggleTopMenuBar}
            id="btn-toggle-top-menu-bar"
            className={`p-1.5 rounded-lg border text-xs font-bold transition-all flex items-center gap-1 ${
              isTopMenuBarVisible
                ? 'bg-purple-500/20 text-purple-300 border-purple-500/40 shadow-sm'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200 border-slate-700'
            }`}
            title="Toggle Top Menu Bar Visibility"
          >
            <Layers className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden xl:inline text-[11px]">Menu Bar</span>
          </button>
        )}

        {appMode === 'gis' && (
          <button
            onClick={onForgeMap}
            id="btn-forge-quick"
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-sm shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-95"
            title="Forge Map Code Editor"
          >
            <Sparkles className="w-3.5 h-3.5 fill-slate-950" />
            <span className="hidden sm:inline text-[11px]">Forge</span>
          </button>
        )}

        <button
          onClick={onOpenExportModal}
          id="btn-export-top"
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition-all text-xs font-medium flex items-center gap-1"
          title="Export Map & Citation"
        >
          <Download className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden lg:inline text-[11px]">Export</span>
        </button>

        <button
          onClick={onOpenUserGuide}
          id="btn-user-guide-top"
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition-all text-xs font-medium flex items-center gap-1"
          title="Interactive User Guide (v3.1.6)"
        >
          <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden lg:inline text-[11px]">Guide</span>
        </button>

        <button
          onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
          id="btn-dark-mode-toggle"
          aria-label="Toggle Dark Mode"
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/80 transition-colors"
          title={settings.darkMode ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
        >
          {settings.darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-400" />}
        </button>

        {/* Top-Right Hamburger Menu Button */}
        <button
          onClick={onToggleRightMenu}
          id="btn-toggle-right-menu"
          aria-label="Version & Settings Menu"
          title="Version v3.1.6, Author & Settings (Right Menu)"
          className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700/80 transition-all focus:outline-none focus:ring-1 focus:ring-amber-500/50 flex items-center gap-1 group"
        >
          <span className="hidden md:inline text-[11px] font-semibold text-slate-300 pl-0.5">Settings</span>
          <Menu className="w-4 h-4 text-cyan-400 group-hover:scale-105 transition-transform" />
        </button>
      </div>
    </header>
  );
};

