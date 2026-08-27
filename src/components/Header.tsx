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
} from 'lucide-react';
import { MapDataset, AppSettings } from '../types';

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
    <header className="sticky top-0 z-30 h-14 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-3 sm:px-4 flex items-center justify-between text-slate-100 shadow-md">
      {/* Left section: Hamburger Menu 1 + Brand Logo */}
      <div className="flex items-center gap-2.5">
        {appMode === 'gis' && (
          <button
            onClick={onToggleLeftMenu}
            id="btn-toggle-left-menu"
            aria-label="Workspace & Features Menu"
            title="Workspace & Data Features (Left Menu)"
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700/80 transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/50 flex items-center gap-1.5 group"
          >
            <Menu className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
            <span className="hidden sm:inline text-xs font-semibold uppercase tracking-wider text-slate-300">Features</span>
          </button>
        )}

        <div className="flex items-center gap-2 pl-0.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 via-amber-400 to-emerald-500 p-0.5 shadow-md shadow-amber-500/10">
            <div className="w-full h-full bg-slate-950 rounded-[6px] flex items-center justify-center">
              <Compass className="w-4 h-4 text-amber-400 animate-pulse" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-extrabold text-base tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                MapForge
              </h1>
              <span className="px-1.5 py-0.2 text-[9px] font-bold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                v3.1.5
              </span>
              <span className="px-1.5 py-0.2 text-[9px] font-bold rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hidden sm:inline-block">
                EPSG:2136
              </span>
            </div>
          </div>
        </div>

        {/* Workspace Mode Switcher (GIS Map vs Cadastral Studio CAD) */}
        {onToggleAppMode && (
          <div className="ml-2 flex items-center bg-slate-950/80 p-0.5 rounded-lg border border-slate-800 text-[11px] font-bold">
            <button
              onClick={() => onToggleAppMode('gis')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all ${
                appMode === 'gis'
                  ? 'bg-slate-800 text-amber-400 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="GIS Leaflet Interactive Map Mode"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span className="hidden md:inline">GIS Map</span>
            </button>
            <button
              onClick={() => onToggleAppMode('cad')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all ${
                appMode === 'cad'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                  : 'text-slate-400 hover:text-amber-400'
              }`}
              title="Cadastral Plan Studio v3.1.5 CAD Surveying Environment"
            >
              <DraftingCompass className="w-3.5 h-3.5" />
              <span>Cadastral Studio</span>
              <span className="text-[9px] px-1 py-0.1 rounded bg-amber-950 text-amber-300 font-mono hidden sm:inline">
                CAD
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Middle section: Active Dataset Badge + GIS Inquiry & Tools Quick Bar */}
      {appMode === 'gis' && (
        <div className="hidden lg:flex items-center gap-2">
          {/* Main Navigation Inquiry & Tools Dropdown / Launcher */}
          {onOpenInquirySuite && (
            <div ref={inquiryMenuRef} className="relative">
              <button
                onClick={() => onOpenInquirySuite()}
                id="btn-inquiry-tools-nav"
                className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm ${
                  isInquiryOpen
                    ? 'bg-amber-500 text-slate-950 shadow-amber-500/20'
                    : 'bg-slate-800/90 hover:bg-slate-700 text-amber-300 border border-amber-500/40 hover:text-amber-200'
                }`}
                title="Open GIS Spatial Inquiry & COGO Measurement Suite"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>Inquiry & Tools</span>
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
                <div className="absolute top-full left-0 mt-1.5 w-64 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95">
                  <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    GIS Spatial Calculations
                  </div>
                  <button
                    onClick={() => {
                      onOpenInquirySuite('distance_bearing');
                      setIsInquiryDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                  >
                    <Ruler className="w-3.5 h-3.5 text-amber-400" />
                    <div>
                      <div className="font-semibold">Distance & Bearing (Inverse)</div>
                      <div className="text-[10px] text-slate-400">Forward/back azimuth, feet, meters</div>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      onOpenInquirySuite('area_perimeter');
                      setIsInquiryDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                  >
                    <Pentagon className="w-3.5 h-3.5 text-pink-400" />
                    <div>
                      <div className="font-semibold">Area & Perimeter Calculator</div>
                      <div className="text-[10px] text-slate-400">Acres, Hectares, Perches, Sq Ft</div>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      onOpenInquirySuite('cogo_radiation');
                      setIsInquiryDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                  >
                    <Compass className="w-3.5 h-3.5 text-emerald-400" />
                    <div>
                      <div className="font-semibold">COGO Radiation (DMS)</div>
                      <div className="text-[10px] text-slate-400">Station coordinates from bearing & dist</div>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      onOpenInquirySuite('coordinate_probe');
                      setIsInquiryDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                  >
                    <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                    <div>
                      <div className="font-semibold">Live Coordinate Probe</div>
                      <div className="text-[10px] text-slate-400">EPSG:2136 Ghana Grid & WGS84</div>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      onOpenInquirySuite('converter');
                      setIsInquiryDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                  >
                    <Globe className="w-3.5 h-3.5 text-purple-400" />
                    <div>
                      <div className="font-semibold">Coordinate System Converter</div>
                      <div className="text-[10px] text-slate-400">Instant 2-way conversion</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/60 border border-slate-700/60 text-xs">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-400">Active:</span>
            <span className="font-semibold text-slate-200 truncate max-w-[150px]">{dataset.title}</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-700/80 text-slate-300 uppercase">
              {dataset.sourceFormat} ({dataset.points.length} pts)
            </span>
          </div>
        </div>
      )}

      {/* Right section: Quick actions + Dark mode + Hamburger Menu 2 */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Mobile/Compact Inquiry & Tools Button */}
        {appMode === 'gis' && onOpenInquirySuite && (
          <button
            onClick={() => onOpenInquirySuite()}
            id="btn-inquiry-tools-mobile"
            className={`lg:hidden px-2 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              isInquiryOpen
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-amber-400 border border-amber-500/40'
            }`}
            title="Inquiry & Measurement Tools"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Inquiry</span>
          </button>
        )}

        {appMode === 'gis' && onToggleTopMenuBar && (
          <button
            onClick={onToggleTopMenuBar}
            id="btn-toggle-top-menu-bar"
            className={`px-2 py-1 rounded-lg border text-xs font-bold transition-all flex items-center gap-1.5 ${
              isTopMenuBarVisible
                ? 'bg-purple-500/20 text-purple-300 border-purple-500/40 shadow-sm'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200 border-slate-700'
            }`}
            title="Toggle Top Menu Bar Visibility"
          >
            <Layers className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline">Menu Bar</span>
          </button>
        )}

        {appMode === 'gis' && (
          <button
            onClick={onForgeMap}
            id="btn-forge-quick"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5 fill-slate-950" />
            <span>Forge Map</span>
          </button>
        )}

        <button
          onClick={onOpenExportModal}
          id="btn-export-top"
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition-all text-xs font-medium flex items-center gap-1.5"
          title="Export Map & Citation"
        >
          <Download className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden md:inline">Export</span>
        </button>

        <button
          onClick={onOpenUserGuide}
          id="btn-user-guide-top"
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition-all text-xs font-medium flex items-center gap-1.5"
          title="Interactive User Guide"
        >
          <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden md:inline">Guide</span>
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
          title="Version, Author & Settings (Right Menu)"
          className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700/80 transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/50 flex items-center gap-1.5 group"
        >
          <span className="hidden sm:inline text-xs font-semibold uppercase tracking-wider text-slate-300 pl-1">Info & Settings</span>
          <Menu className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
        </button>
      </div>
    </header>
  );
};
