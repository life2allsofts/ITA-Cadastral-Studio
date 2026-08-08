import React from 'react';
import { X, Code, FileSpreadsheet, MapPin, Globe, Compass, Table, Palette, HelpCircle, Layers, CheckCircle2, Download, Trash2, PlusCircle } from 'lucide-react';
import { SourceFormat, AppSettings } from '../types';

interface LeftMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: SourceFormat | 'inspector' | 'converter' | 'styling';
  onSelectTab: (tab: SourceFormat | 'inspector' | 'converter' | 'styling') => void;
  onOpenUserGuide: () => void;
  onOpenExportModal?: () => void;
  onNewProject?: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
}

export const LeftMenuDrawer: React.FC<LeftMenuDrawerProps> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  onOpenUserGuide,
  onOpenExportModal,
  onNewProject,
  settings,
  onUpdateSettings,
}) => {
  if (!isOpen) return null;

  const tabs: { id: SourceFormat | 'inspector' | 'converter' | 'styling'; label: string; icon: React.ReactNode; desc: string; badge?: string }[] = [
    {
      id: 'code',
      label: 'Code to Map (Python)',
      icon: <Code className="w-5 h-5 text-amber-400" />,
      desc: 'Parse Matplotlib / Folium code snippets into map figures',
      badge: 'Popular',
    },
    {
      id: 'csv',
      label: 'CSV to Map',
      icon: <FileSpreadsheet className="w-5 h-5 text-emerald-400" />,
      desc: 'Upload CSV with Lat/Lon or Ghana Grid coordinates',
    },
    {
      id: 'ghana_grid',
      label: 'Ghana Grid Converter',
      icon: <Compass className="w-5 h-5 text-yellow-400" />,
      desc: 'Interactive War Office EPSG:2136 Coordinate Calculator',
      badge: 'EPSG:2136',
    },
    {
      id: 'kml',
      label: 'KML / KMZ Importer',
      icon: <MapPin className="w-5 h-5 text-purple-400" />,
      desc: 'Google Earth geospatial features import',
    },
    {
      id: 'geojson',
      label: 'GeoJSON Manager',
      icon: <Globe className="w-5 h-5 text-cyan-400" />,
      desc: 'Load or paste raw GeoJSON FeatureCollections',
    },
    {
      id: 'inspector',
      label: 'Data Inspector Table',
      icon: <Table className="w-5 h-5 text-blue-400" />,
      desc: 'Search, filter, edit, or add spatial data rows',
    },
    {
      id: 'styling',
      label: 'Map Styling & Layers',
      icon: <Palette className="w-5 h-5 text-pink-400" />,
      desc: 'Customize markers, transect lines & grid overlays',
    },
  ];

  return (
    <div className="fixed inset-0 z-[100000] flex">
      {/* Backdrop without blur */}
      <div className="fixed inset-0 bg-slate-950/40 transition-opacity" onClick={onClose} />

      {/* Drawer content panel */}
      <div className="relative w-80 max-w-[85vw] bg-slate-900 border-r border-slate-800 h-full flex flex-col z-10 shadow-2xl animate-in slide-in-from-left duration-200">
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-base text-white tracking-tight">Workspace Features</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feature Navigation List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {onNewProject && (
            <div className="mb-3">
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

          <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            Data Sources & Tools
          </p>

          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  onSelectTab(tab.id);
                  onClose();
                }}
                className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 group ${
                  isActive
                    ? 'bg-amber-500/10 border-amber-500/50 text-white shadow-md shadow-amber-500/5'
                    : 'bg-slate-800/40 border-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                }`}
              >
                <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 shrink-0 group-hover:scale-105 transition-transform">
                  {tab.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm truncate">{tab.label}</span>
                    {tab.badge && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        {tab.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 leading-snug mt-0.5 line-clamp-2">{tab.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom Drawer Action */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 space-y-2">
          {onOpenExportModal && (
            <button
              onClick={() => {
                onOpenExportModal();
                onClose();
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-500/20"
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
            className="w-full py-2.5 px-3 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-medium text-xs flex items-center justify-center gap-2 transition-colors"
          >
            <HelpCircle className="w-4 h-4 text-cyan-400" />
            <span>Open Interactive User Guide</span>
          </button>
        </div>
      </div>
    </div>
  );
};
