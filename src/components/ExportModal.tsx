import React, { useState } from 'react';
import { X, Download, FileText, Globe, FileSpreadsheet, Copy, Check, Sparkles, Award, Image, Loader2, Code2, FileCode, Archive } from 'lucide-react';
import { MapDataset } from '../types';
import {
  exportToGeoJSON,
  exportToKML,
  exportToCSV,
  exportToCodeToMap,
  exportToSVG,
  getBibTeXCitation,
  downloadFile,
  captureMapNodeToPNG,
} from '../utils/exportMap';
import { downloadMapForgeZip } from '../utils/itacadBundle';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  dataset: MapDataset;
  mapContainerRef?: React.RefObject<HTMLDivElement | null>;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  dataset,
}) => {
  const [copiedBib, setCopiedBib] = useState(false);
  const [isCapturingPNG, setIsCapturingPNG] = useState(false);

  // PNG Figure Export Customization States
  const [hideUiControls, setHideUiControls] = useState(true);
  const [includeTitle, setIncludeTitle] = useState(true);
  const [includeLegend, setIncludeLegend] = useState(true);
  const [includeHud, setIncludeHud] = useState(true);

  if (!isOpen) return null;

  const handleExportPNG = async () => {
    setIsCapturingPNG(true);
    try {
      const mapEl = document.getElementById('interactive-map-container') || document.body;
      await captureMapNodeToPNG(
        mapEl as HTMLElement,
        `${dataset.title.replace(/\s+/g, '_')}_MapFigure.png`,
        {
          hideUiControls,
          includeTitle,
          includeLegend,
          includeHud,
        }
      );
    } catch (err) {
      console.error('Failed to capture PNG image:', err);
    } finally {
      setIsCapturingPNG(false);
    }
  };

  const handleExportGeoJSON = () => {
    const geoJson = exportToGeoJSON(dataset);
    downloadFile(geoJson, `${dataset.title.replace(/\s+/g, '_')}.geojson`, 'application/json');
  };

  const handleExportKML = () => {
    const kml = exportToKML(dataset);
    downloadFile(kml, `${dataset.title.replace(/\s+/g, '_')}.kml`, 'application/vnd.google-earth.kml+xml');
  };

  const handleExportCSV = () => {
    const csv = exportToCSV(dataset);
    downloadFile(csv, `${dataset.title.replace(/\s+/g, '_')}_coords.csv`, 'text/csv');
  };

  const handleExportCodeToMap = () => {
    const code = exportToCodeToMap(dataset);
    downloadFile(code, `${dataset.title.replace(/\s+/g, '_')}_CodeToMap.ts`, 'text/typescript');
  };

  const handleExportSVG = () => {
    const svg = exportToSVG(dataset);
    downloadFile(svg, `${dataset.title.replace(/\s+/g, '_')}_MapVector.svg`, 'image/svg+xml');
  };

  const [isExportingZip, setIsExportingZip] = useState(false);

  const handleExportMapForgeZip = async () => {
    setIsExportingZip(true);
    try {
      await downloadMapForgeZip(dataset);
    } catch (err) {
      console.error('Failed to export MapForge ZIP package:', err);
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleCopyBib = () => {
    const bib = getBibTeXCitation(dataset);
    navigator.clipboard.writeText(bib);
    setCopiedBib(true);
    setTimeout(() => setCopiedBib(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
      {/* Backdrop without blur */}
      <div className="fixed inset-0 bg-slate-950/50 transition-opacity" onClick={onClose} />

      {/* Modal Container */}
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Download className="w-5 h-5 text-emerald-400" />
            <h2 className="font-extrabold text-base text-white">Export Map & Citations</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Dataset Title Box */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Target Figure</span>
            <h3 className="font-bold text-sm text-white">{dataset.title}</h3>
            <p className="text-xs text-slate-400">
              Contains {dataset.points.length} spatial points ({dataset.metadata.crsUsed || 'EPSG:2136 / WGS84'})
            </p>
          </div>

          {/* PNG Map Customization Panel */}
          <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                PNG Figure Elements
              </label>
              <span className="text-[10px] text-slate-400">Choose what to include on exported image</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer hover:bg-slate-800/80 transition-colors">
                <input
                  type="checkbox"
                  checked={hideUiControls}
                  onChange={(e) => setHideUiControls(e.target.checked)}
                  className="rounded text-amber-500 focus:ring-amber-400 bg-slate-800 border-slate-700 w-4 h-4"
                />
                <span className="text-slate-200 text-[11px] font-medium">Clean Figure (Hide UI Buttons)</span>
              </label>

              <label className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer hover:bg-slate-800/80 transition-colors">
                <input
                  type="checkbox"
                  checked={includeTitle}
                  onChange={(e) => setIncludeTitle(e.target.checked)}
                  className="rounded text-amber-500 focus:ring-amber-400 bg-slate-800 border-slate-700 w-4 h-4"
                />
                <span className="text-slate-200 text-[11px] font-medium">Include Title Header</span>
              </label>

              <label className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer hover:bg-slate-800/80 transition-colors">
                <input
                  type="checkbox"
                  checked={includeLegend}
                  onChange={(e) => setIncludeLegend(e.target.checked)}
                  className="rounded text-amber-500 focus:ring-amber-400 bg-slate-800 border-slate-700 w-4 h-4"
                />
                <span className="text-slate-200 text-[11px] font-medium">Include Map Legend</span>
              </label>

              <label className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer hover:bg-slate-800/80 transition-colors">
                <input
                  type="checkbox"
                  checked={includeHud}
                  onChange={(e) => setIncludeHud(e.target.checked)}
                  className="rounded text-amber-500 focus:ring-amber-400 bg-slate-800 border-slate-700 w-4 h-4"
                />
                <span className="text-slate-200 text-[11px] font-medium">Include Coordinate Inspector</span>
              </label>
            </div>
          </div>

          {/* Export Format Grid */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Download Map Figure & Spatial Formats
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={handleExportPNG}
                disabled={isCapturingPNG}
                className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-600/10 hover:from-amber-500/30 hover:to-amber-600/20 border border-amber-500/40 text-left transition-all flex flex-col gap-1.5 group cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <Image className="w-5 h-5 text-amber-400 group-hover:scale-110 transition-transform" />
                  {isCapturingPNG && <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />}
                </div>
                <span className="font-extrabold text-xs text-amber-300">PNG Map Figure</span>
                <span className="text-[10px] text-slate-300 leading-tight">High-DPI image of active map canvas</span>
              </button>

              <button
                onClick={handleExportGeoJSON}
                className="p-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors flex flex-col gap-1.5 group cursor-pointer"
              >
                <Globe className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-xs text-white">GeoJSON Vector</span>
                <span className="text-[10px] text-slate-400 leading-tight">Standard GIS feature collection</span>
              </button>

              <button
                onClick={handleExportKML}
                className="p-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors flex flex-col gap-1.5 group cursor-pointer"
              >
                <FileText className="w-5 h-5 text-purple-400 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-xs text-white">KML Document</span>
                <span className="text-[10px] text-slate-400 leading-tight">Google Earth placemarks & paths</span>
              </button>

              <button
                onClick={handleExportCSV}
                className="p-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors flex flex-col gap-1.5 group cursor-pointer"
              >
                <FileSpreadsheet className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-xs text-white">CSV Table</span>
                <span className="text-[10px] text-slate-400 leading-tight">Dual WGS84 & Ghana Grid ft</span>
              </button>

              <button
                onClick={handleExportSVG}
                className="p-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors flex flex-col gap-1.5 group cursor-pointer"
              >
                <Code2 className="w-5 h-5 text-pink-400 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-xs text-white">SVG Vector Map</span>
                <span className="text-[10px] text-slate-400 leading-tight">Scalable SVG graphics file</span>
              </button>

              <button
                onClick={handleExportCodeToMap}
                className="p-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-left transition-colors flex flex-col gap-1.5 group cursor-pointer"
              >
                <FileCode className="w-5 h-5 text-blue-400 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-xs text-white">CodeToMap Script</span>
                <span className="text-[10px] text-slate-400 leading-tight">Runnable TS/JS Leaflet code</span>
              </button>

              <button
                onClick={handleExportMapForgeZip}
                disabled={isExportingZip}
                className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-teal-600/15 to-emerald-600/10 hover:from-emerald-500/30 hover:to-teal-600/20 border border-emerald-500/40 text-left transition-all flex flex-col gap-1.5 group cursor-pointer col-span-2"
              >
                <div className="flex items-center justify-between">
                  <Archive className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
                  {isExportingZip && <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-xs text-emerald-300">MapForge Complete Archive (.zip)</span>
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">Includes ITACAD</span>
                </div>
                <span className="text-[10px] text-slate-300 leading-tight">
                  Complete MapForge bundle containing all datasets and the bundled ITACAD AutoCAD AutoLISP folder
                </span>
              </button>
            </div>
          </div>

          {/* Citation snippet box */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <Award className="w-4 h-4" /> Research BibTeX Citation
              </span>
              <button
                onClick={handleCopyBib}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold border border-amber-500/40 flex items-center gap-1.5 transition-colors"
              >
                {copiedBib ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedBib ? 'Copied to Clipboard!' : 'Copy BibTeX'}</span>
              </button>
            </div>
            <pre className="text-[10px] font-mono text-slate-300 p-2.5 bg-slate-900 rounded-xl border border-slate-800 overflow-x-auto leading-relaxed">
              {getBibTeXCitation(dataset)}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white transition-colors"
          >
            Close Window
          </button>
        </div>
      </div>
    </div>
  );
};
