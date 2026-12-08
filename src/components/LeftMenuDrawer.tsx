import React from 'react';
import {
  X,
  Code,
  FileSpreadsheet,
  MapPin,
  Globe,
  Compass,
  Table,
  Palette,
  HelpCircle,
  Layers,
  CheckCircle2,
  Download,
  Trash2,
  PlusCircle,
  Crosshair,
  MousePointer,
  Ruler,
  FileText,
  Sun,
  Moon,
  Eye,
  EyeOff,
  Calculator,
  ArrowLeft,
  Edit3,
} from 'lucide-react';
import { SourceFormat, AppSettings, DrawToolType } from '../types';
import { BrandLogo } from './BrandLogo';

interface LeftMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: SourceFormat | 'inspector' | 'converter' | 'styling';
  onSelectTab: (tab: SourceFormat | 'inspector' | 'converter' | 'styling') => void;
  onOpenUserGuide: () => void;
  onOpenExportModal?: () => void;
  onOpenCadastralPlan?: () => void;
  onOpenSitePlanEntry?: () => void;
  onBackToCsvImport?: () => void;
  onNewProject?: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onOpenInquirySuite?: (mode?: string) => void;
  onSelectDrawTool?: (tool: DrawToolType) => void;
  isTopMenuBarVisible?: boolean;
  onToggleTopMenuBar?: () => void;
}

export const LeftMenuDrawer: React.FC<LeftMenuDrawerProps> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  onOpenUserGuide,
  onOpenExportModal,
  onOpenCadastralPlan,
  onOpenSitePlanEntry,
  onBackToCsvImport,
  onNewProject,
  settings,
  onUpdateSettings,
  onOpenInquirySuite,
  onSelectDrawTool,
  isTopMenuBarVisible = true,
  onToggleTopMenuBar,
}) => {
  if (!isOpen) return null;

  const dataTabs: { id: SourceFormat | 'inspector' | 'converter' | 'styling'; label: string; icon: React.ReactNode; desc: string; badge?: string }[] = [
    {
      id: 'csv',
      label: 'CSV to Map',
      icon: <FileSpreadsheet className="w-4 h-4 text-emerald-400" />,
      desc: 'Upload CSV with Lat/Lon or Ghana Grid coordinates',
      badge: 'Primary',
    },
    {
      id: 'code',
      label: 'Code to Map (Python)',
      icon: <Code className="w-4 h-4 text-amber-400" />,
      desc: 'Parse Matplotlib / Folium code snippets into map figures',
    },
    {
      id: 'ghana_grid',
      label: 'Ghana Grid Converter',
      icon: <Compass className="w-4 h-4 text-yellow-400" />,
      desc: 'Interactive War Office EPSG:2136 Coordinate Calculator',
      badge: 'EPSG:2136',
    },
    {
      id: 'kml',
      label: 'KML / KMZ Importer',
      icon: <MapPin className="w-4 h-4 text-purple-400" />,
      desc: 'Google Earth geospatial features import',
    },
    {
      id: 'geojson',
      label: 'GeoJSON Manager',
      icon: <Globe className="w-4 h-4 text-cyan-400" />,
      desc: 'Load or paste raw GeoJSON FeatureCollections',
    },
    {
      id: 'inspector',
      label: 'Data Inspector Table',
      icon: <Table className="w-4 h-4 text-blue-400" />,
      desc: 'Search, filter, edit, or add spatial data rows',
    },
    {
      id: 'styling',
      label: 'Map Styling & Layers',
      icon: <Palette className="w-4 h-4 text-pink-400" />,
      desc: 'Customize markers, transect lines & grid overlays',
    },
  ];

  return (
    <div className="fixed inset-0 z-[100000] flex select-none">
      {/* Backdrop without blur */}
      <div className="fixed inset-0 bg-slate-950/50 transition-opacity" onClick={onClose} />

      {/* Drawer content panel */}
      <div className="relative w-84 max-w-[85vw] bg-slate-900 border-r border-slate-800 h-full flex flex-col z-10 shadow-2xl animate-in slide-in-from-left duration-200">
        {/* Drawer Header */}
        <div className="p-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2">
            <BrandLogo size={24} className="shrink-0" />
            <div>
              <h2 className="font-bold text-sm text-white tracking-tight">Workspace & Spatial Tools</h2>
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

        {/* Feature Navigation List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* New Project / Clear Canvas Action */}
          {onNewProject && (
            <div>
              <button
                onClick={() => {
                  onNewProject();
                  onClose();
                }}
                id="btn-new-project-drawer"
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-red-500/20 via-amber-500/20 to-red-500/20 hover:from-red-500/30 hover:to-amber-500/30 border border-amber-500/40 text-amber-300 hover:text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-amber-400 stroke-[2.5]" />
                <span>New Project / Clear Canvas</span>
              </button>
            </div>
          )}

          {/* SECTION 1: Data Import & Spatial Inquiry Suite */}
          <div className="space-y-1.5">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5" /> Spatial Tools & COGO Suite
            </p>

            {/* Return to CSV Import & Edit Coordinates */}
            {onBackToCsvImport && (
              <button
                onClick={() => {
                  onBackToCsvImport();
                  onClose();
                }}
                className="w-full text-left p-2.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 transition-all flex items-start gap-2.5 group cursor-pointer"
              >
                <div className="p-1.5 rounded-lg bg-slate-900 border border-cyan-500/40 shrink-0">
                  <ArrowLeft className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs text-cyan-300">Back to CSV Import</span>
                    <span className="px-1.5 py-0.2 text-[9px] font-bold rounded bg-cyan-900/60 text-cyan-200">Edit</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-tight">
                    Return to CSV Import &amp; Point Roles table with your map points
                  </p>
                </div>
              </button>
            )}

            {/* Primary Cadastral Tool: Site Plan Generator */}
            {onOpenSitePlanEntry && (
              <button
                onClick={() => {
                  onOpenSitePlanEntry();
                  onClose();
                }}
                className="w-full text-left p-2.5 rounded-xl border border-amber-500/50 bg-gradient-to-r from-amber-500/20 via-amber-950/30 to-slate-900 hover:from-amber-500/30 hover:to-slate-800 transition-all flex items-start gap-2.5 group cursor-pointer shadow-md shadow-amber-950/20"
              >
                <div className="p-1.5 rounded-lg bg-slate-900 border border-amber-500/50 shrink-0">
                  <FileSpreadsheet className="w-4 h-4 text-amber-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs text-amber-300">Site Plan Generator</span>
                    <span className="text-[9px] font-black text-amber-200 font-mono">
                      PRIMARY
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-tight">
                    Import CSV or enter Northings, Eastings, Label coordinates (Ghana Grid EPSG:2136)
                  </p>
                </div>
              </button>
            )}

            {/* Interactive Edit Corners & Measure Distance on GIS Map */}
            <button
              onClick={() => {
                onSelectDrawTool?.('edit_points');
                onClose();
              }}
              className="w-full text-left p-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 transition-all flex items-start gap-2.5 group cursor-pointer"
            >
              <div className="p-1.5 rounded-lg bg-slate-900 border border-amber-500/40 shrink-0">
                <Edit3 className="w-4 h-4 text-amber-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-amber-300">Edit / Move Corners</span>
                  <span className="px-1.5 py-0.2 text-[9px] font-bold rounded bg-amber-900/60 text-amber-200">Map Edit</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-tight">
                  Drag corner pillars on the GIS map or click to edit labels &amp; coordinates
                </p>
              </div>
            </button>

            <button
              onClick={() => {
                onSelectDrawTool?.('measure_distance');
                onClose();
              }}
              className="w-full text-left p-2.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 transition-all flex items-start gap-2.5 group cursor-pointer"
            >
              <div className="p-1.5 rounded-lg bg-slate-900 border border-cyan-500/40 shrink-0">
                <Ruler className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-cyan-300">Measure Distance Tool</span>
                  <span className="px-1.5 py-0.2 text-[9px] font-bold rounded bg-cyan-900/60 text-cyan-200">Pillar Snap</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-tight">
                  Measure distances &amp; bearings between corner pillars or any two map points
                </p>
              </div>
            </button>

            {/* 0. CSV to Map (First on the menu list before coordinates extraction tool) */}
            <button
              onClick={() => {
                onSelectTab('csv');
                onClose();
              }}
              className="w-full text-left p-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 transition-all flex items-start gap-2.5 group cursor-pointer"
            >
              <div className="p-1.5 rounded-lg bg-slate-900 border border-emerald-500/40 shrink-0">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-emerald-300">CSV to Map</span>
                  <span className="px-1.5 py-0.2 text-[9px] font-bold rounded bg-emerald-900/60 text-emerald-200">Import</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-tight">
                  Import CSV coordinates with paper size selector (A4-A0) & cadastral plan generator
                </p>
              </div>
            </button>

            {/* 1. Coordinate Extraction Tool */}
            <button
              onClick={() => {
                onSelectDrawTool?.('coord_extract');
                onOpenInquirySuite?.('coordinate_probe');
                onClose();
              }}
              className="w-full text-left p-2.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 transition-all flex items-start gap-2.5 group cursor-pointer"
            >
              <div className="p-1.5 rounded-lg bg-slate-900 border border-cyan-500/40 shrink-0">
                <Crosshair className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-cyan-300">Coordinate Extraction Tool</span>
                  <span className="px-1.5 py-0.2 text-[9px] font-bold rounded bg-cyan-900/60 text-cyan-200">Probe</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-tight">
                  Crosshair map probe for EPSG:2136 & Lat/Lon with 1-click clipboard
                </p>
              </div>
            </button>

            {/* 2. Interactive Area Measurement Tool */}
            <button
              onClick={() => {
                onSelectDrawTool?.('measure_area');
                onOpenInquirySuite?.('area_perimeter');
                onClose();
              }}
              className="w-full text-left p-2.5 rounded-xl border border-pink-500/30 bg-pink-500/10 hover:bg-pink-500/20 transition-all flex items-start gap-2.5 group cursor-pointer"
            >
              <div className="p-1.5 rounded-lg bg-slate-900 border border-pink-500/40 shrink-0">
                <MousePointer className="w-4 h-4 text-pink-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-pink-300">Area Calculation Tool</span>
                  <span className="px-1.5 py-0.2 text-[9px] font-bold rounded bg-pink-900/60 text-pink-200">Precision</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-tight">
                  Point exact building corners, live acres, Undo/Redo & save polygon
                </p>
              </div>
            </button>

            {/* 3. Distance & Bearing (Inverse) */}
            <button
              onClick={() => {
                onOpenInquirySuite?.('distance_bearing');
                onClose();
              }}
              className="w-full text-left p-2 rounded-lg border border-slate-800 bg-slate-800/50 hover:bg-slate-800 transition-colors flex items-center gap-2.5 cursor-pointer"
            >
              <div className="p-1.5 rounded bg-slate-900 border border-slate-800 shrink-0">
                <Ruler className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="font-semibold text-xs text-slate-200 block">Distance & Bearing (Inverse)</span>
                <span className="text-[10px] text-slate-400 block truncate">Forward/back azimuth, feet & meters</span>
              </div>
            </button>

            {/* 4. COGO Radiation */}
            <button
              onClick={() => {
                onOpenInquirySuite?.('cogo_radiation');
                onClose();
              }}
              className="w-full text-left p-2 rounded-lg border border-slate-800 bg-slate-800/50 hover:bg-slate-800 transition-colors flex items-center gap-2.5 cursor-pointer"
            >
              <div className="p-1.5 rounded bg-slate-900 border border-slate-800 shrink-0">
                <Compass className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="font-semibold text-xs text-slate-200 block">COGO Radiation (DMS)</span>
                <span className="text-[10px] text-slate-400 block truncate">Traverse stationing from bearing & dist</span>
              </div>
            </button>
          </div>

          {/* SECTION 2: Data Sources & Import */}
          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Data Sources & Formats
            </p>

            {dataTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    onSelectTab(tab.id);
                    onClose();
                  }}
                  className={`w-full text-left p-2 rounded-xl border transition-all flex items-start gap-2.5 group cursor-pointer ${
                    isActive
                      ? 'bg-amber-500/10 border-amber-500/50 text-white shadow-md shadow-amber-500/5'
                      : 'bg-slate-800/40 border-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                  }`}
                >
                  <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 shrink-0 group-hover:scale-105 transition-transform">
                    {tab.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs truncate">{tab.label}</span>
                      {tab.badge && (
                        <span className="px-1.5 py-0.2 text-[9px] font-bold rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          {tab.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 leading-tight mt-0.5 line-clamp-1">{tab.desc}</p>
                  </div>
                </button>
              );
            })}

            {onOpenCadastralPlan && (
              <button
                onClick={() => {
                  onOpenCadastralPlan();
                  onClose();
                }}
                className="w-full text-left p-2 rounded-xl border border-pink-500/30 bg-pink-500/10 hover:bg-pink-500/20 text-pink-300 transition-all flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-pink-400" />
                  <span className="font-bold text-xs">Cadastral Site Plan Sheet</span>
                </div>
                <span className="text-[9px] font-bold bg-pink-500/20 px-1.5 py-0.2 rounded">4-Grid A4</span>
              </button>
            )}
          </div>

          {/* SECTION 3: Workspace View Controls */}
          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Workspace View Controls
            </p>

            {onToggleTopMenuBar && (
              <button
                onClick={onToggleTopMenuBar}
                className="w-full text-left p-2 rounded-lg border border-slate-800 bg-slate-800/40 hover:bg-slate-800 text-slate-300 flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2">
                  {isTopMenuBarVisible ? <Eye className="w-3.5 h-3.5 text-purple-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-500" />}
                  <span className="text-xs font-semibold">Top Navigation Menu Bar</span>
                </div>
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                  isTopMenuBarVisible ? 'bg-purple-500/20 text-purple-300' : 'bg-slate-800 text-slate-500'
                }`}>
                  {isTopMenuBarVisible ? 'SHOW' : 'HIDE'}
                </span>
              </button>
            )}

            <button
              onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
              className="w-full text-left p-2 rounded-lg border border-slate-800 bg-slate-800/40 hover:bg-slate-800 text-slate-300 flex items-center justify-between cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2">
                {settings.darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-400" />}
                <span className="text-xs font-semibold">{settings.darkMode ? 'Light UI Theme' : 'Dark UI Theme'}</span>
              </div>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                {settings.darkMode ? 'Dark' : 'Light'}
              </span>
            </button>
          </div>
        </div>

        {/* Bottom Drawer Actions */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/70 space-y-2">
          {onOpenExportModal && (
            <button
              onClick={() => {
                onOpenExportModal();
                onClose();
              }}
              className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
            >
              <Download className="w-4 h-4 stroke-[2.5]" />
              <span>Export Map & Citations</span>
            </button>
          )}

          <button
            onClick={() => {
              onOpenUserGuide();
              onClose();
            }}
            className="w-full py-2 px-3 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-cyan-400" />
            <span>Open Interactive User Guide</span>
          </button>
        </div>
      </div>
    </div>
  );
};
