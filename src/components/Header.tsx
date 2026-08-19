import React from 'react';
import { Menu, MapPin, Sparkles, BookOpen, Download, Moon, Sun, Layers, Compass, HelpCircle } from 'lucide-react';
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
}) => {
  return (
    <header className="sticky top-0 z-30 h-16 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 flex items-center justify-between text-slate-100 shadow-lg">
      {/* Left section: Hamburger Menu 1 + Brand Logo */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleLeftMenu}
          id="btn-toggle-left-menu"
          aria-label="Workspace & Features Menu"
          title="Workspace & Data Features (Left Menu)"
          className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700/80 transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/50 flex items-center gap-1.5 group"
        >
          <Menu className="w-5 h-5 text-amber-400 group-hover:scale-110 transition-transform" />
          <span className="hidden sm:inline text-xs font-semibold uppercase tracking-wider text-slate-300">Features</span>
        </button>

        <div className="flex items-center gap-2.5 pl-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 via-amber-400 to-emerald-500 p-0.5 shadow-md shadow-amber-500/10">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Compass className="w-5 h-5 text-amber-400 animate-pulse" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                MapForge
              </h1>
              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                v2.0.5
              </span>
              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 hidden sm:inline-block">
                EPSG:2136
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden md:block leading-none">
              Geospatial Code & Ghana Grid Platform
            </p>
          </div>
        </div>
      </div>

      {/* Middle section: Active Dataset Badge */}
      <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/60 border border-slate-700/60 text-xs">
        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
        <span className="text-slate-400">Active:</span>
        <span className="font-semibold text-slate-200 truncate max-w-[200px]">{dataset.title}</span>
        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-700/80 text-slate-300 uppercase">
          {dataset.sourceFormat} ({dataset.points.length} pts)
        </span>
      </div>

      {/* Right section: Quick actions + Dark mode + Hamburger Menu 2 */}
      <div className="flex items-center gap-2">
        {onToggleTopMenuBar && (
          <button
            onClick={onToggleTopMenuBar}
            id="btn-toggle-top-menu-bar"
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all flex items-center gap-1.5 ${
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

        <button
          onClick={onForgeMap}
          id="btn-forge-quick"
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-95"
        >
          <Sparkles className="w-4 h-4 fill-slate-950" />
          <span>Forge Map</span>
        </button>

        <button
          onClick={onOpenExportModal}
          id="btn-export-top"
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition-all text-xs font-medium flex items-center gap-1.5"
          title="Export Map & Citation"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          <span className="hidden md:inline">Export</span>
        </button>

        <button
          onClick={onOpenUserGuide}
          id="btn-user-guide-top"
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition-all text-xs font-medium flex items-center gap-1.5"
          title="Interactive User Guide"
        >
          <HelpCircle className="w-4 h-4 text-cyan-400" />
          <span className="hidden md:inline">Guide</span>
        </button>

        <button
          onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
          id="btn-dark-mode-toggle"
          aria-label="Toggle Dark Mode"
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/80 transition-colors"
          title={settings.darkMode ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
        >
          {settings.darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-400" />}
        </button>

        {/* Top-Right Hamburger Menu Button */}
        <button
          onClick={onToggleRightMenu}
          id="btn-toggle-right-menu"
          aria-label="Version & Settings Menu"
          title="Version, Author & Settings (Right Menu)"
          className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700/80 transition-all focus:outline-none focus:ring-2 focus:ring-amber-500/50 flex items-center gap-1.5 group"
        >
          <span className="hidden sm:inline text-xs font-semibold uppercase tracking-wider text-slate-300 pl-1">Info & Settings</span>
          <Menu className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
        </button>
      </div>
    </header>
  );
};
