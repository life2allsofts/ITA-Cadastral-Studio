import React from 'react';
import {
  Menu,
  MapPin,
  DraftingCompass,
  Map as MapIcon,
  Settings as SettingsIcon,
  FileSpreadsheet,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { MapDataset, AppSettings } from '../types';
import { BrandLogo } from './BrandLogo';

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
      <div className="flex items-center gap-1 sm:gap-2 min-w-0 flex-1 overflow-x-auto scrollbar-none">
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

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pl-0.5">
          <BrandLogo size={24} className="shrink-0 sm:w-7 sm:h-7" />
          <div className="flex items-center gap-1.5">
            <h1 className="font-black text-[11px] sm:text-sm tracking-tight text-white whitespace-nowrap shrink-0">
              ITA-Cadastral-Studio
            </h1>
            <span className="hidden md:inline-block text-[10px] font-mono font-semibold text-amber-300 whitespace-nowrap shrink-0">
              v3.3.7
            </span>
            <span className="text-[10px] font-mono text-cyan-300 hidden xl:inline-block whitespace-nowrap shrink-0">
              · EPSG:2136
            </span>
          </div>
        </div>

        {/* Primary vs Secondary Workspace Mode Switcher (Site Plan Generator | GIS Map | Cadastral Studio) */}
        {onToggleAppMode && (
          <div className="ml-0.5 sm:ml-2 flex items-center bg-slate-950/90 p-0.5 rounded-lg border border-slate-800 text-[10px] sm:text-[11px] font-bold shrink-0">
            <button
              onClick={() => {
                onToggleAppMode('siteplan');
                onOpenSitePlanEntry?.();
              }}
              className={`px-1.5 sm:px-2 py-0.5 rounded-md flex items-center gap-1 transition-all cursor-pointer ${
                appMode === 'siteplan'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-extrabold'
                  : 'text-slate-300 hover:text-amber-400'
              }`}
              title="Cadastral Site Plan Generator (Primary Application)"
            >
              <FileSpreadsheet className="w-3 h-3 hidden sm:block" />
              <span className="hidden sm:inline whitespace-nowrap">Site Plan Generator</span>
              <span className="sm:hidden text-[9.5px] whitespace-nowrap">Site Plan</span>
            </button>
            <button
              onClick={() => onToggleAppMode('gis')}
              className={`px-1.5 sm:px-2 py-0.5 rounded-md flex items-center gap-1 transition-all cursor-pointer ${
                appMode === 'gis'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-extrabold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="GIS Leaflet Interactive Map Mode"
            >
              <MapIcon className="w-3 h-3 hidden sm:block" />
              <span className="hidden sm:inline whitespace-nowrap">GIS Map</span>
              <span className="sm:hidden text-[9.5px] whitespace-nowrap">GIS</span>
            </button>
            <button
              onClick={() => onToggleAppMode('cad')}
              className={`px-1.5 sm:px-2 py-0.5 rounded-md flex items-center gap-1 transition-all cursor-pointer ${
                appMode === 'cad'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-extrabold'
                  : 'text-slate-400 hover:text-amber-400'
              }`}
              title="Cadastral Plan Studio v3.3.7 CAD Surveying Environment"
            >
              <DraftingCompass className="w-3 h-3 hidden sm:block" />
              <span className="hidden sm:inline whitespace-nowrap">Cadastral Studio</span>
              <span className="text-[9.5px] font-mono sm:hidden whitespace-nowrap">
                CAD
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Middle section: Active Dataset Badge (Desktop) */}
      {appMode === 'gis' && (
        <div className="hidden md:flex items-center gap-2 shrink-0 mx-2">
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

      {/* Right section: Fullscreen + Settings Menu Button (Guide lives inside Settings) */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 ml-1.5">
        {onToggleFullscreen && (
          <button
            onClick={onToggleFullscreen}
            id="btn-header-fullscreen"
            aria-label="Toggle Fullscreen"
            title={isFullscreen ? 'Exit Full Screen Workspace (Esc / F11)' : 'Toggle Full Screen Workspace (F11)'}
            className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer shadow-sm text-xs font-bold focus:outline-none focus:ring-1 focus:ring-amber-500/50 ${
              isFullscreen
                ? 'bg-amber-500 text-slate-950 font-extrabold border-amber-400'
                : 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white border-slate-700/80'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-950" /> : <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />}
            <span className="hidden sm:inline text-xs font-bold">
              {isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
            </span>
          </button>
        )}

        <button
          onClick={onToggleRightMenu}
          id="btn-toggle-right-menu"
          aria-label="Platform Settings & Preferences"
          title="Platform Settings, User Guide & Preferences"
          className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700/80 transition-all focus:outline-none focus:ring-1 focus:ring-amber-500/50 flex items-center gap-1.5 group cursor-pointer shadow-sm"
        >
          <span className="hidden sm:inline text-xs font-bold text-slate-200">Settings</span>
          <SettingsIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400 group-hover:rotate-45 transition-transform duration-200" />
        </button>
      </div>
    </header>
  );
};
