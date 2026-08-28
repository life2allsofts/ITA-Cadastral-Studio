import React, { useState } from 'react';
import {
  X,
  Info,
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
  Code,
  FileSpreadsheet,
  MapPin,
  Globe,
  Compass,
  Table,
  Download,
  FileText,
  Eye,
  EyeOff,
  Crosshair,
  MousePointer,
  Ruler,
  Calculator,
} from 'lucide-react';
import { AppSettings, AppTheme, BasemapStyle, CoordinateDisplayMode, DrawToolType, SourceFormat } from '../types';
import { RESEARCH_METADATA } from '../utils/ghanaGrid';

interface RightMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onOpenUserGuide: () => void;
  onSelectTab?: (tab: SourceFormat | 'inspector' | 'converter' | 'styling') => void;
  onOpenExportModal?: () => void;
  onOpenCadastralPlan?: () => void;
  onOpenInquirySuite?: (mode?: string) => void;
  onSelectDrawTool?: (tool: DrawToolType) => void;
  isTopMenuBarVisible?: boolean;
  onToggleTopMenuBar?: () => void;
}

export const RightMenuDrawer: React.FC<RightMenuDrawerProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onOpenUserGuide,
  onSelectTab,
  onOpenExportModal,
  onOpenCadastralPlan,
  onOpenInquirySuite,
  onSelectDrawTool,
  isTopMenuBarVisible = true,
  onToggleTopMenuBar,
}) => {
  const [copiedBib, setCopiedBib] = useState(false);

  if (!isOpen) return null;

  const bibtexText = `@software{tetteh_apotey_mapforge_2026,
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

  const handleLaunchTool = (tab: SourceFormat | 'inspector' | 'converter' | 'styling') => {
    if (onSelectTab) {
      onSelectTab(tab);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100000] flex justify-end select-none">
      {/* Backdrop without blur */}
      <div className="fixed inset-0 bg-slate-950/50 transition-opacity" onClick={onClose} />

      {/* Drawer content panel */}
      <div className="relative w-96 max-w-[90vw] bg-slate-900 border-l border-slate-800 h-full flex flex-col z-10 shadow-2xl animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2">
            <Info className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="font-bold text-sm text-white tracking-tight">Version, Tools & Settings</h2>
              <p className="text-[10px] text-slate-400 font-mono">MapForge v3.1.7</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* Section 1: Version & Author Info */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-800/80 via-slate-800/40 to-slate-900 border border-slate-700/80 shadow-inner space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Award className="w-4 h-4" /> Application Specs
              </span>
              <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                v3.1.7 Cadastral Edition
              </span>
            </div>

            <div>
              <h3 className="text-sm font-extrabold text-white">MapForge GIS Platform</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Developed by <span className="text-amber-300 font-semibold">{RESEARCH_METADATA.author}</span>
              </p>
              <p className="text-[11px] text-slate-400">{RESEARCH_METADATA.role}</p>
            </div>

            <div className="pt-2 border-t border-slate-700/60 space-y-1 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Projection standard:</span>
                <span className="font-mono font-semibold text-emerald-400">{RESEARCH_METADATA.epsgCode}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Survey Foot Conversion:</span>
                <span className="font-mono text-slate-200">1 ft = {RESEARCH_METADATA.surveyFootConversion} m</span>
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

          {/* Section 2: Full Tools & Features Directory Launcher */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
              <Layers className="w-4 h-4 text-purple-400" /> Tools & Features Directory
            </p>

            <div className="grid grid-cols-2 gap-2">
              {/* Coordinate Extraction */}
              <button
                onClick={() => {
                  onSelectDrawTool?.('coord_extract');
                  onOpenInquirySuite?.('coordinate_probe');
                  onClose();
                }}
                className="p-2.5 rounded-xl bg-cyan-950/40 hover:bg-cyan-900/40 border border-cyan-800/60 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-cyan-300 font-bold text-xs">
                  <Crosshair className="w-4 h-4 text-cyan-400" /> Coord Extraction
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Map probe EPSG:2136</div>
              </button>

              {/* Area Calculation */}
              <button
                onClick={() => {
                  onSelectDrawTool?.('measure_area');
                  onOpenInquirySuite?.('area_perimeter');
                  onClose();
                }}
                className="p-2.5 rounded-xl bg-pink-950/40 hover:bg-pink-900/40 border border-pink-800/60 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-pink-300 font-bold text-xs">
                  <MousePointer className="w-4 h-4 text-pink-400" /> Area Calculator
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Precision polygon acres</div>
              </button>

              {/* Code to Map */}
              <button
                onClick={() => handleLaunchTool('code')}
                className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs">
                  <Code className="w-4 h-4" /> Code to Map
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Python script parser</div>
              </button>

              {/* CSV Importer */}
              <button
                onClick={() => handleLaunchTool('csv')}
                className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs">
                  <FileSpreadsheet className="w-4 h-4" /> CSV Importer
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Lat/Lon & Ghana Grid</div>
              </button>

              {/* KML/KMZ */}
              <button
                onClick={() => handleLaunchTool('kml')}
                className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-purple-400 font-bold text-xs">
                  <MapPin className="w-4 h-4" /> KML/KMZ Tool
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Google Earth layers</div>
              </button>

              {/* GeoJSON */}
              <button
                onClick={() => handleLaunchTool('geojson')}
                className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-cyan-400 font-bold text-xs">
                  <Globe className="w-4 h-4" /> GeoJSON Manager
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">FeatureCollections</div>
              </button>

              {/* Ghana Grid */}
              <button
                onClick={() => handleLaunchTool('ghana_grid')}
                className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-yellow-400 font-bold text-xs">
                  <Compass className="w-4 h-4" /> Ghana Grid EPSG:2136
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">War Office calculator</div>
              </button>

              {/* Data Table */}
              <button
                onClick={() => handleLaunchTool('inspector')}
                className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-blue-400 font-bold text-xs">
                  <Table className="w-4 h-4" /> Data Inspector
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Search & edit dataset</div>
              </button>
            </div>

            {onOpenCadastralPlan && (
              <button
                onClick={() => {
                  onOpenCadastralPlan();
                  onClose();
                }}
                className="w-full p-2.5 rounded-xl bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/30 text-pink-300 font-bold text-xs flex items-center justify-between transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-pink-400" /> Cadastral Site Plan Generator (4-Grid A4)
                </span>
                <span className="text-[10px] font-bold bg-pink-500/20 px-2 py-0.5 rounded">Lands Comm.</span>
              </button>
            )}

            {onOpenExportModal && (
              <button
                onClick={() => {
                  onOpenExportModal();
                  onClose();
                }}
                className="w-full p-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-bold text-xs flex items-center justify-between transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Download className="w-4 h-4 text-emerald-400" /> Export Map, GeoJSON, CSV & SVG
                </span>
                <span className="text-[10px] font-bold bg-emerald-500/20 px-2 py-0.5 rounded">Export</span>
              </button>
            )}
          </div>

          {/* Section 3: Settings */}
          <div className="space-y-3.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
              <Settings className="w-4 h-4 text-amber-400" /> Platform Settings
            </p>

            {/* Theme Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Color Theme Palette</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'slate', name: 'Default Slate', color: 'bg-slate-700' },
                  { id: 'emerald', name: 'Ghana Emerald 🇬🇭', color: 'bg-emerald-600' },
                  { id: 'indigo', name: 'Royal Indigo', color: 'bg-indigo-600' },
                  { id: 'amber', name: 'Gold Coast Amber', color: 'bg-amber-600' },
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
                    <span className="truncate">{t.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Basemap Selection */}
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

            {/* Dark Mode & Top Menu Bar Toggles */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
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
                  {settings.darkMode ? 'ENABLED' : 'DISABLED'}
                </span>
              </button>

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
                  <span>Nav Bar Live Inspector</span>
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
                  <Info className="w-4 h-4 text-amber-400" />
                  <span>Canvas Inspector HUD</span>
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  settings.showCanvasInspector ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-700 text-slate-400'
                }`}>
                  {settings.showCanvasInspector ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          </div>

          {/* Section 4: Citation & BibTeX */}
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
              Tetteh, Kwame Apotey. ({RESEARCH_METADATA.year}). <em>{RESEARCH_METADATA.title}</em> (Version 3.1.7). {RESEARCH_METADATA.publisher}. DOI: {RESEARCH_METADATA.doi}.
            </p>
          </div>
        </div>

        {/* Bottom Drawer Actions */}
        <div className="p-3.5 border-t border-slate-800 bg-slate-950/70 space-y-2">
          <button
            onClick={() => {
              onOpenUserGuide();
              onClose();
            }}
            className="w-full py-2 px-3 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-cyan-400" />
            <span>Open Interactive User Guide (v3.1.7)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
