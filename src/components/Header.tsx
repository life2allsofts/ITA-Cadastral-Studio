import React from 'react';
import {
  Menu,
  MapPin,
  Compass,
  DraftingCompass,
  Map as MapIcon,
  Settings as SettingsIcon,
  BookOpen,
  FileSpreadsheet,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { MapDataset, AppSettings } from '../types';

interface HeaderProps {
  dataset: MapDataset;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onToggleLeftMenu: () => void;
  onToggleRightMenu: () => void;
  onOpenUserGuide?: () => void;
  onOpenExportModal?: () => void;
  onForgeMap?: () => void;
  isTopMenuBarVisible?: boolean;
  onToggleTopMenuBar?: () => void;
  appMode?: 'siteplan' | 'gis' | 'cad';
  onToggleAppMode?: (mode: 'siteplan' | 'gis' | 'cad') => void;
  onOpenSitePlanEntry?: () => void;
  onOpenInquirySuite?: (mode?: string) => void;
  isInquiryOpen?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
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
  appMode = 'siteplan',
  onToggleAppMode,
  onOpenSitePlanEntry,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  return (
    <header className="sticky top-0 z-50 h-12 bg-slate-900/98 backdrop-blur border-b border-slate-800 px-2 sm:px-4 flex items-center justify-between text-slate-100 shadow-md select-none">
      {/* Left section: Features Menu + Brand Logo + Mode Switch */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
        {appMode === 'gis' && (
          <button
            onClick={onToggleLeftMenu}
            id="btn-toggle-left-menu"
            aria-label="Workspace & Features Menu"
            title="Workspace Features & Spatial Tools (Left Menu)"
            className="p-1.5 sm:px-2 sm:py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700/80 transition-all focus:outline-none focus:ring-1 focus:ring-amber-500/50 flex items-center gap-1.5 group shrink-0 cursor-pointer shadow-sm"
          >
            <Menu className="w-4 h-4 text-amber-400 group-hover:scale-105 transition-transform" />
            <span className="hidden sm:inline text-xs font-bold text-slate-200">Features</span>
          </button>
        )}

        <div className="flex items-center gap-1.5 shrink-0 pl-0.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-500 via-amber-400 to-emerald-500 p-0.5 shadow-sm shadow-amber-500/10 shrink-0">
            <div className="w-full h-full bg-slate-950 rounded-[5px] flex items-center justify-center">
              <Compass className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            </div>
          </div>
          <div className="flex items-center gap-1">
            <h1 className="font-black text-sm tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
              MapForge
            </h1>
            <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-md bg-amber-500/25 text-amber-300 border border-amber-500/40 font-mono shadow-sm">
              v3.3.6
            </span>
            <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-mono hidden xl:inline-block">
              EPSG:2136
            </span>
            <span
              className="hidden lg:inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono"
              title="Auto-Save Active (v3.3.6): All changes are automatically preserved against accidental browser refresh"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Auto-Save Active
            </span>
          </div>
        </div>

        {/* Primary vs Secondary Workspace Mode Switcher (Site Plan Generator | GIS Map | Cadastral Studio) */}
        {onToggleAppMode && (
          <div className="ml-1 sm:ml-2 flex items-center bg-slate-950/90 p-0.5 rounded-lg border border-slate-800 text-[11px] font-bold shrink-0">
            <button
              onClick={() => {
                onToggleAppMode('siteplan');
                onOpenSitePlanEntry?.();
              }}
              className={`px-2 py-0.5 rounded-md flex items-center gap-1 transition-all cursor-pointer ${
                appMode === 'siteplan'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-extrabold'
                  : 'text-slate-300 hover:text-amber-400'
              }`}
              title="Statutory Lands Commission Site Plan Generator (Primary Application)"
            >
              <FileSpreadsheet className="w-3 h-3" />
              <span className="hidden sm:inline">Site Plan Generator</span>
              <span className="sm:hidden text-[9px]">Site Plan</span>
            </button>
            <button
              onClick={() => onToggleAppMode('gis')}
              className={`px-2 py-0.5 rounded-md flex items-center gap-1 transition-all cursor-pointer ${
                appMode === 'gis'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-extrabold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="GIS Leaflet Interactive Map Mode"
            >
              <MapIcon className="w-3 h-3" />
              <span className="hidden sm:inline">GIS Map</span>
              <span className="sm:hidden text-[9px]">GIS</span>
            </button>
            <button
              onClick={() => onToggleAppMode('cad')}
              className={`px-2 py-0.5 rounded-md flex items-center gap-1 transition-all cursor-pointer ${
                appMode === 'cad'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-extrabold'
                  : 'text-slate-400 hover:text-amber-400'
              }`}
              title="Cadastral Plan Studio v3.3.0 CAD Surveying Environment"
            >
              <DraftingCompass className="w-3 h-3" />
              <span className="hidden sm:inline">Cadastral Studio</span>
              <span className="text-[9px] font-mono sm:hidden">
                CAD
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Middle section: Active Dataset Badge (Desktop) */}
      {appMode === 'gis' && (
        <div className="hidden md:flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/70 border border-slate-700/60 text-[11px]">
            <MapPin className="w-3 h-3 text-emerald-400" />
            <span className="text-slate-400">Active:</span>
            <span className="font-semibold text-slate-200 truncate max-w-[180px]">{dataset.title}</span>
            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-slate-700/80 text-slate-300 uppercase">
              {dataset.points.length} pts
            </span>
          </div>
        </div>
      )}

      {/* Right section: Fullscreen + User Guide + Settings Hamburger Menu Button */}
      <div className="flex items-center gap-1.5 shrink-0">
        {onToggleFullscreen && (
          <button
            onClick={onToggleFullscreen}
            id="btn-header-fullscreen"
            aria-label="Toggle Fullscreen"
            title={isFullscreen ? 'Exit Full Screen Workspace (Esc / F11)' : 'Toggle Full Screen Workspace (F11)'}
            className={`px-2 sm:px-2.5 py-1.5 rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer shadow-sm text-xs font-bold focus:outline-none focus:ring-1 focus:ring-amber-500/50 ${
              isFullscreen
                ? 'bg-amber-500 text-slate-950 font-extrabold border-amber-400'
                : 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white border-slate-700/80'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4 text-slate-950" /> : <Maximize2 className="w-4 h-4 text-amber-400" />}
            <span className="hidden sm:inline text-xs font-bold">
              {isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
            </span>
          </button>
        )}

        {onOpenUserGuide && (
          <button
            onClick={onOpenUserGuide}
            id="btn-header-user-guide"
            aria-label="Interactive User Guide"
            title="Open Interactive User Guide & Feature Tutorials"
            className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 hover:text-amber-200 border border-amber-500/40 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm text-xs font-bold focus:outline-none focus:ring-1 focus:ring-amber-500/50"
          >
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold">Guide</span>
          </button>
        )}

        <button
          onClick={onToggleRightMenu}
          id="btn-toggle-right-menu"
          aria-label="Platform Settings & Preferences"
          title="Platform & Survey Settings & Preferences (Right Menu)"
          className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700/80 transition-all focus:outline-none focus:ring-1 focus:ring-amber-500/50 flex items-center gap-1.5 group cursor-pointer shadow-sm"
        >
          <span className="hidden sm:inline text-xs font-bold text-slate-200">Settings</span>
          <SettingsIcon className="w-4 h-4 text-cyan-400 group-hover:rotate-45 transition-transform duration-200" />
        </button>
      </div>
    </header>
  );
};
