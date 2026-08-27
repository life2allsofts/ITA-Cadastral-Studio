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
} from 'lucide-react';
import { AppSettings, AppTheme, BasemapStyle, CoordinateDisplayMode, SourceFormat } from '../types';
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
    <div className="fixed inset-0 z-[100000] flex justify-end">
      {/* Backdrop without blur */}
      <div className="fixed inset-0 bg-slate-950/40 transition-opacity" onClick={onClose} />

      {/* Drawer content panel */}
      <div className="relative w-96 max-w-[90vw] bg-slate-900 border-l border-slate-800 h-full flex flex-col z-10 shadow-2xl animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2">
            <Info className="w-5 h-5 text-cyan-400" />
            <h2 className="font-bold text-base text-white tracking-tight">Version, Tools & Settings</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Section 1: Version & Author Info */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-800/80 via-slate-800/40 to-slate-900 border border-slate-700/80 shadow-inner space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Award className="w-4 h-4" /> Application Specs
              </span>
              <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                v3.1.4 Cadastral Edition
              </span>
            </div>

            <div>
              <h3 className="text-base font-extrabold text-white">MapForge GIS Platform</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Developed by <span className="text-amber-300 font-semibold">{RESEARCH_METADATA.author}</span>
              </p>
              <p className="text-[11px] text-slate-400">{RESEARCH_METADATA.role}</p>
            </div>

            <div className="pt-2 border-t border-slate-700/60 space-y-1.5 text-xs">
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
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5 border-b border-slate-800 pb-2">
              <Layers className="w-4 h-4 text-purple-400" /> Tools & Features Directory
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleLaunchTool('code')}
                className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs">
                  <Code className="w-4 h-4" /> Code to Map
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Python script parser</div>
              </button>

              <button
                onClick={() => handleLaunchTool('csv')}
                className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs">
                  <FileSpreadsheet className="w-4 h-4" /> CSV Importer
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Lat/Lon & Ghana Grid</div>
              </button>

              <button
                onClick={() => handleLaunchTool('kml')}
                className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-purple-400 font-bold text-xs">
                  <MapPin className="w-4 h-4" /> KML/KMZ Tool
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Google Earth layers</div>
              </button>

              <button
                onClick={() => handleLaunchTool('geojson')}
                className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-cyan-400 font-bold text-xs">
                  <Globe className="w-4 h-4" /> GeoJSON Manager
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Geometries & FeatureCollections</div>
              </button>

              <button
                onClick={() => handleLaunchTool('ghana_grid')}
                className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-yellow-400 font-bold text-xs">
                  <Compass className="w-4 h-4" /> Ghana Grid EPSG:2136
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">War Office calculator</div>
              </button>

              <button
                onClick={() => handleLaunchTool('inspector')}
                className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-blue-400 font-bold text-xs">
                  <Table className="w-4 h-4" /> Data Table Inspector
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
          <div className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 border-b border-slate-800 pb-2">
              <Settings className="w-4 h-4 text-amber-400" /> Platform Settings
            </p>

            {/* Theme Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Color Theme Palette</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'slate', name: 'Default Slate', color: 'bg-slate-700' },
                  { id: 'emerald', name: 'Ghana Emerald 🇬🇭', color: 'bg-emerald-600' },
                  { id: 'amber', name: 'Survey Gold 📐', color: 'bg-amber-600' },
                  { id: 'dark', name: 'Cyber GIS ⚡', color: 'bg-cyan-700' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onUpdateSettings({ theme: t.id as AppTheme })}
                    className={`p-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                      settings.theme === t.id
                        ? 'bg-slate-800 border-amber-500 text-white shadow-md'
                        : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span className={`w-3 h-3 rounded-full ${t.color}`} />
                    <span className="truncate">{t.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Dark Mode Toggle */}
            <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-200">Dark Mode Theme</p>
                <p className="text-[11px] text-slate-400">High contrast dark canvas for low-light GIS research</p>
              </div>
              <button
                onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
                className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                  settings.darkMode
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                    : 'bg-slate-700 border-slate-600 text-slate-300'
                }`}
              >
                {settings.darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>
            </div>

            {/* Default Basemap */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Default Map Basemap Layer</label>
              <select
                value={settings.defaultBasemap}
                onChange={(e) => onUpdateSettings({ defaultBasemap: e.target.value as BasemapStyle })}
                className="w-full p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-200 focus:ring-2 focus:ring-amber-500/50 outline-none"
              >
                <option value="carto-dark">CARTO Dark Matter (Night GIS)</option>
                <option value="carto-light">CARTO Positron (High Contrast Light)</option>
                <option value="osm">OpenStreetMap Standard</option>
                <option value="satellite">Esri World Imagery (Satellite)</option>
                <option value="topo">OpenTopoMap (Topographic)</option>
              </select>
            </div>

            {/* Coordinate Display Mode */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Coordinate Inspector Display Format</label>
              <select
                value={settings.coordDisplayMode}
                onChange={(e) => onUpdateSettings({ coordDisplayMode: e.target.value as CoordinateDisplayMode })}
                className="w-full p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-200 focus:ring-2 focus:ring-amber-500/50 outline-none"
              >
                <option value="both">Both WGS84 Lat/Lon & Ghana Grid (Recommended)</option>
                <option value="ghana_grid_ft">Ghana Grid Survey Feet (EPSG:2136)</option>
                <option value="ghana_grid_m">Ghana Grid Meters</option>
                <option value="wgs84">WGS84 Degrees (EPSG:4326)</option>
              </select>
            </div>

            {/* Toggles */}
            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>Connect Transect Pathways automatically</span>
                <input
                  type="checkbox"
                  checked={settings.autoConnectTransect}
                  onChange={(e) => onUpdateSettings({ autoConnectTransect: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-800 text-amber-500 focus:ring-amber-500/50 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-sky-400"></span>
                  Show Geo Grid Lines (Lat/Lon)
                </span>
                <input
                  type="checkbox"
                  checked={settings.showGeoGrid ?? (settings.showGridOverlay ?? true)}
                  onChange={(e) => {
                    const nextVal = e.target.checked;
                    const ghanaVal = settings.showGhanaGrid ?? (settings.showGridOverlay ?? true);
                    onUpdateSettings({
                      showGeoGrid: nextVal,
                      showGridOverlay: nextVal || ghanaVal,
                      gridOverlayMode: nextVal ? (ghanaVal ? 'both' : 'geo') : (ghanaVal ? 'ghana_grid' : 'none'),
                    });
                  }}
                  className="rounded border-slate-700 bg-slate-800 text-sky-500 focus:ring-sky-500/50 w-4 h-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                  Show Ghana National Grid Lines (EPSG:2136)
                </span>
                <input
                  type="checkbox"
                  checked={settings.showGhanaGrid ?? (settings.showGridOverlay ?? true)}
                  onChange={(e) => {
                    const nextVal = e.target.checked;
                    const geoVal = settings.showGeoGrid ?? (settings.showGridOverlay ?? true);
                    onUpdateSettings({
                      showGhanaGrid: nextVal,
                      showGridOverlay: geoVal || nextVal,
                      gridOverlayMode: geoVal ? (nextVal ? 'both' : 'geo') : (nextVal ? 'ghana_grid' : 'none'),
                    });
                  }}
                  className="rounded border-slate-700 bg-slate-800 text-amber-500 focus:ring-amber-500/50 w-4 h-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>Display Permanent Point Labels</span>
                <input
                  type="checkbox"
                  checked={settings.showPointLabels}
                  onChange={(e) => onUpdateSettings({ showPointLabels: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-800 text-amber-500 focus:ring-amber-500/50 w-4 h-4"
                />
              </label>

              <div className="pt-2 border-t border-slate-800 space-y-2">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">HUD & Controls Visibility</p>

                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                  <span>Show Top Bar Live Coordinates Inspector</span>
                  <input
                    type="checkbox"
                    checked={settings.showNavInspector !== false}
                    onChange={(e) => onUpdateSettings({ showNavInspector: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-800 text-emerald-500 focus:ring-emerald-500/50 w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                  <span>Show Canvas Inspector HUD (Bottom-Left)</span>
                  <input
                    type="checkbox"
                    checked={settings.showCanvasInspector}
                    onChange={(e) => onUpdateSettings({ showCanvasInspector: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-800 text-amber-500 focus:ring-amber-500/50 w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                  <span>Show Canvas Zoom Controls (Top-Right)</span>
                  <input
                    type="checkbox"
                    checked={settings.showCanvasControls}
                    onChange={(e) => onUpdateSettings({ showCanvasControls: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-800 text-blue-500 focus:ring-blue-500/50 w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                  <span>Show Canvas Legend (Bottom-Right)</span>
                  <input
                    type="checkbox"
                    checked={settings.showCanvasLegend !== false}
                    onChange={(e) => onUpdateSettings({ showCanvasLegend: e.target.checked })}
                    className="rounded border-slate-700 bg-slate-800 text-emerald-500 focus:ring-emerald-500/50 w-4 h-4 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Section 4: Research & Support Links */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-emerald-400" /> Research & Support Links
            </p>

            <div className="space-y-2 text-xs">
              <a
                href={RESEARCH_METADATA.zenodoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-slate-200 flex items-center justify-between group transition-colors"
              >
                <span className="font-medium group-hover:text-amber-400">Zenodo Research Publication</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-400" />
              </a>

              <a
                href={RESEARCH_METADATA.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 text-slate-200 flex items-center justify-between group transition-colors"
              >
                <span className="font-medium group-hover:text-amber-400">GitHub Repository & Source</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-400" />
              </a>

              <button
                onClick={() => {
                  onOpenUserGuide();
                  onClose();
                }}
                className="w-full p-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-medium flex items-center justify-between transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5" /> Interactive User Guide
                </span>
                <span className="text-[10px] font-bold bg-cyan-500/20 px-1.5 py-0.5 rounded">Launch</span>
              </button>
            </div>

            {/* BibTeX copy box */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-400">Manuscript BibTeX Citation</span>
                <button
                  onClick={handleCopyBib}
                  className="text-[10px] font-medium text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {copiedBib ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedBib ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
              <pre className="text-[10px] font-mono text-slate-400 overflow-x-auto p-2 bg-slate-900 rounded border border-slate-800/80 leading-relaxed">
                {bibtexText}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
