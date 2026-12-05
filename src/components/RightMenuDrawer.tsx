import React, { useState } from 'react';
import {
  X,
  Settings,
  BookOpen,
  ExternalLink,
  Copy,
  Check,
  Moon,
  Sun,
  Award,
  HelpCircle,
  Layers,
  Eye,
  EyeOff,
  Crosshair,
  Ruler,
  Compass,
  Sliders,
  Sparkles,
  Palette,
} from 'lucide-react';
import { AppSettings, AppTheme, BasemapStyle, CoordinateDisplayMode } from '../types';
import { RESEARCH_METADATA } from '../utils/ghanaGrid';
import { BrandLogo } from './BrandLogo';

interface RightMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onOpenUserGuide: () => void;
  isTopMenuBarVisible?: boolean;
  onToggleTopMenuBar?: () => void;
}

export const RightMenuDrawer: React.FC<RightMenuDrawerProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onOpenUserGuide,
  isTopMenuBarVisible = true,
  onToggleTopMenuBar,
}) => {
  const [copiedBib, setCopiedBib] = useState(false);

  if (!isOpen) return null;

  const bibtexText = `@software{tetteh_apotey_ita_cadastral_studio_2026,
  author = {${RESEARCH_METADATA.author}},
  title = {${RESEARCH_METADATA.title}},
  year = {${RESEARCH_METADATA.year}},
  publisher = {${RESEARCH_METADATA.publisher}},
  doi = {${RESEARCH_METADATA.doi}},
  url = {${RESEARCH_METADATA.zenodoUrl}}
}`;

  const handleCopyBib = () => {
    navigator.clipboard.writeText(bibtexText);
    setCopiedBib(true);
    setTimeout(() => setCopiedBib(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-[100000] flex justify-end select-none">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-slate-950/50 transition-opacity" onClick={onClose} />

      {/* Drawer content panel */}
      <div className="relative w-96 max-w-[90vw] bg-slate-900 border-l border-slate-800 h-full flex flex-col z-10 shadow-2xl animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2">
            <BrandLogo size={24} className="shrink-0" />
            <div>
              <h2 className="font-bold text-sm text-white tracking-tight">Platform Settings & Preferences</h2>
              <p className="text-[10px] text-slate-400 font-mono">ITA-Cadastral-Studio v3.3.7</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body - Help & Settings */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* Interactive User Guide Quick Access */}
          <button
            onClick={() => {
              onOpenUserGuide();
              onClose();
            }}
            id="btn-settings-user-guide"
            className="w-full p-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-extrabold text-amber-200">Interactive User Guide</span>
                <span className="block text-[10px] text-slate-300 truncate">Workflow tutorials, Ghana Grid &amp; CAD reference</span>
              </div>
            </div>
            <HelpCircle className="w-4 h-4 text-amber-300 shrink-0" />
          </button>

          {/* Section 1: Map Theme & UI Appearance */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
              <Palette className="w-4 h-4 text-amber-400" /> Appearance & Theme
            </p>

            {/* Dark / Light UI Mode Toggle */}
            <button
              onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
              className="w-full p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 flex items-center justify-between text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                {settings.darkMode ? <Moon className="w-4 h-4 text-amber-400" /> : <Sun className="w-4 h-4 text-amber-400" />}
                <span>Dark Mode Theme</span>
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                settings.darkMode ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-700 text-slate-400'
              }`}>
                {settings.darkMode ? 'DARK' : 'LIGHT'}
              </span>
            </button>

            {/* Color Accent Palette */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Accent Theme Palette</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'slate', name: 'Default Slate', color: 'bg-slate-500' },
                  { id: 'emerald', name: 'Ghana Emerald 🇬🇭', color: 'bg-emerald-500' },
                  { id: 'amber', name: 'Gold Coast Amber', color: 'bg-amber-500' },
                  { id: 'dark', name: 'Midnight Onyx', color: 'bg-indigo-500' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onUpdateSettings({ theme: t.id as AppTheme })}
                    className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                      settings.theme === t.id
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 shadow-sm'
                        : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className={`w-3 h-3 rounded-full ${t.color}`} />
                    <span className="truncate text-[11px]">{t.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Default Basemap */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Default Map Basemap</label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'carto-dark', name: 'Dark Matter' },
                  { id: 'carto-light', name: 'Positron Light' },
                  { id: 'osm', name: 'OpenStreetMap' },
                  { id: 'satellite', name: 'Esri Satellite' },
                  { id: 'topo', name: 'OpenTopoMap' },
                ].map((bm) => (
                  <button
                    key={bm.id}
                    onClick={() => onUpdateSettings({ defaultBasemap: bm.id as BasemapStyle })}
                    className={`p-2 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                      settings.defaultBasemap === bm.id
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/60 font-bold'
                        : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {bm.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 2: Surveying & Geodetic Precision */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
              <Ruler className="w-4 h-4 text-cyan-400" /> Surveying & Azimuth Precision
            </p>

            {/* Whole Circle Bearing (WCB) Format */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Whole Circle Bearing (WCB) Azimuth</label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => onUpdateSettings({ bearingFormat: 'DM' })}
                  className={`p-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer text-left ${
                    (settings.bearingFormat || 'DM') === 'DM'
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60 font-bold'
                      : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="font-semibold text-[11px]">DM (Default)</div>
                  <div className="text-[9.5px] text-cyan-400 font-mono">056°01'</div>
                </button>
                <button
                  onClick={() => onUpdateSettings({ bearingFormat: 'DM_DEC' as any })}
                  className={`p-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer text-left ${
                    (settings.bearingFormat as string) === 'DM_DEC'
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60 font-bold'
                      : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="font-semibold text-[11px]">DM (Decimals)</div>
                  <div className="text-[9.5px] text-slate-400 font-mono">056°01.3'</div>
                </button>
                <button
                  onClick={() => onUpdateSettings({ bearingFormat: 'DMS' })}
                  className={`p-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer text-left ${
                    settings.bearingFormat === 'DMS'
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60 font-bold'
                      : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="font-semibold text-[11px]">DMS Sec</div>
                  <div className="text-[9.5px] text-slate-400 font-mono">056°01'15"</div>
                </button>
              </div>
            </div>

            {/* Distance Precision Decimals */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Distance Decimal Precision</label>
              <div className="grid grid-cols-4 gap-1.5">
                {[0, 1, 2, 3].map((dec) => (
                  <button
                    key={dec}
                    onClick={() => onUpdateSettings({ distanceDecimals: dec })}
                    className={`py-1.5 rounded-lg border text-xs font-mono font-bold transition-colors cursor-pointer text-center ${
                      (settings.distanceDecimals ?? 1) === dec
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 shadow-sm'
                        : 'bg-slate-800/60 border-slate-700/80 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    .{dec} dec
                  </button>
                ))}
              </div>
            </div>

            {/* Coordinate Display Standard */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Coordinate Inspector Display</label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'both', label: 'Ghana Grid + WGS84' },
                  { id: 'ghana_grid_ft', label: 'Ghana Grid (Feet)' },
                  { id: 'ghana_grid_m', label: 'Ghana Grid (Meters)' },
                  { id: 'wgs84', label: 'WGS84 (Lat / Lon)' },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => onUpdateSettings({ coordDisplayMode: m.id as CoordinateDisplayMode })}
                    className={`p-2 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                      settings.coordDisplayMode === m.id
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/60 font-bold'
                        : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 3: Viewport Overlays & HUD Visibility */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
              <Sliders className="w-4 h-4 text-emerald-400" /> Overlays & Viewport Controls
            </p>

            {/* Top Navigation Menu Bar */}
            {onToggleTopMenuBar && (
              <button
                onClick={onToggleTopMenuBar}
                className="w-full p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 flex items-center justify-between text-xs font-medium text-slate-200 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {isTopMenuBarVisible ? <Eye className="w-4 h-4 text-purple-400" /> : <EyeOff className="w-4 h-4 text-slate-500" />}
                  <span>Top Navigation Menu Bar</span>
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  isTopMenuBarVisible ? 'bg-purple-500/20 text-purple-300' : 'bg-slate-700 text-slate-400'
                }`}>
                  {isTopMenuBarVisible ? 'VISIBLE' : 'HIDDEN'}
                </span>
              </button>
            )}

            {/* Nav Bar Live Inspector */}
            <button
              onClick={() => onUpdateSettings({ showNavInspector: settings.showNavInspector === false })}
              className="w-full p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 flex items-center justify-between text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Crosshair className="w-4 h-4 text-emerald-400" />
                <span>Top Bar Live Coordinates</span>
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                settings.showNavInspector !== false ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700 text-slate-400'
              }`}>
                {settings.showNavInspector !== false ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* Canvas HUD Inspector */}
            <button
              onClick={() => onUpdateSettings({ showCanvasInspector: !settings.showCanvasInspector })}
              className="w-full p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 flex items-center justify-between text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-amber-400" />
                <span>Canvas Inspector HUD</span>
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                settings.showCanvasInspector ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-700 text-slate-400'
              }`}>
                {settings.showCanvasInspector ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* Ghana National Grid EPSG:2136 Overlay */}
            <button
              onClick={() => onUpdateSettings({ showGhanaGrid: !settings.showGhanaGrid })}
              className="w-full p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 flex items-center justify-between text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-yellow-400" />
                <span>Ghana Grid (EPSG:2136) Lines</span>
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                settings.showGhanaGrid ? 'bg-yellow-500/20 text-yellow-300' : 'bg-slate-700 text-slate-400'
              }`}>
                {settings.showGhanaGrid ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* Geo Grid Lines */}
            <button
              onClick={() => onUpdateSettings({ showGeoGrid: !settings.showGeoGrid })}
              className="w-full p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 flex items-center justify-between text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-400" />
                <span>Geo Grid (Lat/Lon) Lines</span>
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                settings.showGeoGrid ? 'bg-sky-500/20 text-sky-300' : 'bg-slate-700 text-slate-400'
              }`}>
                {settings.showGeoGrid ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* Permanent Point Labels */}
            <button
              onClick={() => onUpdateSettings({ showLabelsPermanent: !settings.showLabelsPermanent })}
              className="w-full p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 flex items-center justify-between text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span>Permanent Point Labels</span>
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                settings.showLabelsPermanent ? 'bg-purple-500/20 text-purple-300' : 'bg-slate-700 text-slate-400'
              }`}>
                {settings.showLabelsPermanent ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Section 4: Geodetic System & Specs */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-800/80 via-slate-800/40 to-slate-900 border border-slate-700/80 shadow-inner space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Award className="w-4 h-4" /> Geodetic Specifications
              </span>
              <span className="text-xs font-mono font-bold text-amber-300">
                v3.3.7 Cadastral
              </span>
            </div>

            <div className="pt-1 space-y-1 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Projection:</span>
                <span className="font-mono font-semibold text-emerald-400">{RESEARCH_METADATA.epsgCode}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Spheroid:</span>
                <span className="font-mono text-slate-200">War Office / Clarke 1880</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Survey Foot:</span>
                <span className="font-mono text-slate-200">1 ft = {RESEARCH_METADATA.surveyFootConversion} m</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Author:</span>
                <span className="font-semibold text-amber-300">{RESEARCH_METADATA.author}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Research DOI:</span>
                <a
                  href={RESEARCH_METADATA.zenodoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-amber-400 hover:underline flex items-center gap-1"
                >
                  {RESEARCH_METADATA.doi} <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Section 5: Academic Citation & BibTeX */}
          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-emerald-400" /> Academic Citation
              </span>
              <button
                onClick={handleCopyBib}
                className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 flex items-center gap-1 transition-colors cursor-pointer"
              >
                {copiedBib ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedBib ? 'Copied' : 'Copy BibTeX'}</span>
              </button>
            </div>
            <p className="text-xs text-slate-300 font-serif leading-relaxed">
              Tetteh, Kwame Apotey. ({RESEARCH_METADATA.year}). <em>{RESEARCH_METADATA.title}</em> (Version 3.3.7). {RESEARCH_METADATA.publisher}. DOI: {RESEARCH_METADATA.doi}.
            </p>
          </div>

          {/* Section 6: Professional Responsibility */}
          <div className="p-3 rounded-2xl bg-slate-950/60 border border-amber-500/30 text-[11px] text-slate-300 leading-relaxed">
            <strong className="text-amber-300 block mb-1">Professional Responsibility</strong>
            The resulting plans and data can be reviewed by licensed surveyors, who determine whether the source data and generated output are suitable for their intended purpose.
          </div>
        </div>
      </div>
    </div>
  );
};
