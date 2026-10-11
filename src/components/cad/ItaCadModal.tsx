import React, { useState } from 'react';
import {
  X,
  Download,
  FileCode,
  Copy,
  Check,
  Terminal,
  Layers,
  Sparkles,
  BookOpen,
  FileSpreadsheet,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { ITACAD_FILES, downloadItaCadZip, downloadItaCadFile } from '../../utils/itacadBundle';

interface ItaCadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ItaCadModal: React.FC<ItaCadModalProps> = ({ isOpen, onClose }) => {
  const [copiedMacro, setCopiedMacro] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);

  if (!isOpen) return null;

  const cuiMacro = `^C^C(if (not c:ITACAD) (load "C:/ITA-CAD/ITACAD.lsp"));ITACAD`;

  const handleCopyMacro = () => {
    navigator.clipboard.writeText(cuiMacro);
    setCopiedMacro(true);
    setTimeout(() => setCopiedMacro(false), 2000);
  };

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    try {
      await downloadItaCadZip();
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000000] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-4xl bg-slate-900 border border-amber-500/50 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between select-none">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-700 text-slate-950 flex items-center justify-center font-bold shadow-md shadow-amber-500/20">
              <Terminal className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-white tracking-tight flex items-center gap-1.5">
                  <span>ITA CAD 🗺️📐</span>
                  <span className="text-amber-400 font-mono text-xs font-bold">AutoLISP Companion for AutoCAD</span>
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  v3.3.1
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Native AutoCAD &amp; Civil 3D AutoLISP suite: Load with <span className="text-amber-300 font-mono font-bold">APPLOAD</span> &bull; Start with command <span className="text-cyan-300 font-mono font-bold">ITACAD</span> or <span className="text-cyan-300 font-mono font-bold">ITA</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-slate-200">
          {/* Hero Banner: One-Click Full Package Download */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-500/20 via-amber-950/40 to-slate-950 border border-amber-500/50 shadow-lg space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-amber-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Download Complete ITACAD AutoCAD Companion Suite</span>
                </h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Includes <span className="text-amber-300 font-mono font-bold">ITACAD.lsp</span>, all 8 companion modules (<code className="text-slate-200 font-mono">mf-*.lsp</code>), statutory sample survey (<code className="text-slate-200 font-mono">vivian.csv</code>), and full documentation.
                </p>
              </div>

              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={downloadingZip}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{downloadingZip ? 'Packaging ZIP...' : 'Download ITACAD Suite (.zip)'}</span>
              </button>
            </div>

            {/* Quick 3-Step Setup Instructions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-500/30 text-amber-300">
                  STEP 1
                </span>
                <p className="font-bold text-slate-200 text-xs">Extract to PC</p>
                <p className="text-[11px] text-slate-400">Extract ZIP to <code className="text-amber-300 font-mono">C:\ITA-CAD\</code> or any folder of your choice.</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-cyan-500/30 text-cyan-300">
                  STEP 2
                </span>
                <p className="font-bold text-slate-200 text-xs">APPLOAD in AutoCAD</p>
                <p className="text-[11px] text-slate-400">In AutoCAD, type <span className="text-cyan-300 font-mono font-bold">APPLOAD</span> &rarr; Browse to <code className="text-slate-200 font-mono">ITACAD.lsp</code> &rarr; Click Load.</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-500/30 text-emerald-300">
                  STEP 3
                </span>
                <p className="font-bold text-slate-200 text-xs">Type ITACAD or ITA</p>
                <p className="text-[11px] text-slate-400">At the command prompt, type <span className="text-emerald-300 font-mono font-bold">ITACAD</span> (or <span className="text-emerald-300 font-mono font-bold">ITA</span>) to select your CSV and generate!</p>
              </div>
            </div>
          </div>

          {/* Files List with Individual Download Actions */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <FileCode className="w-3.5 h-3.5 text-cyan-400" />
                <span>Companion Files in ITACAD Suite</span>
              </h4>
              <span className="text-[11px] text-slate-400">
                11 files included
              </span>
            </div>

            <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/60 max-h-56 overflow-y-auto">
              {ITACAD_FILES.map((f) => (
                <div key={f.name} className="p-2.5 px-3.5 flex items-center justify-between hover:bg-slate-800/40 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {f.name.endsWith('.csv') ? (
                      <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : f.name.endsWith('.md') ? (
                      <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : (
                      <FileCode className="w-4 h-4 text-cyan-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-100">{f.name}</span>
                        <span className="text-[10px] text-slate-500 font-mono">{f.size}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">{f.description}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => downloadItaCadFile(f.name)}
                    className="p-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                    title={`Download ${f.name}`}
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span className="hidden sm:inline text-[11px]">Download</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* CUI Ribbon & Toolbar Integration Macro */}
          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                Optional: Add ITACAD to AutoCAD Ribbon / Toolbar (CUI Macro)
              </span>
              <button
                type="button"
                onClick={handleCopyMacro}
                className="text-[11px] text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                {copiedMacro ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedMacro ? 'Copied Macro!' : 'Copy CUI Macro'}</span>
              </button>
            </div>
            <div className="bg-slate-900 rounded-xl p-2 font-mono text-[11px] text-emerald-300 border border-slate-800 select-all overflow-x-auto">
              {cuiMacro}
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              In AutoCAD, type <strong className="text-slate-300">CUI</strong> &rarr; Create New Command &rarr; Paste macro into Macro field &rarr; Drag onto your custom Ribbon Panel or Quick Access Toolbar.
            </p>
          </div>

          {/* AutoCAD Layer Reference */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span>Standard Statutory AutoCAD Layers Generated</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-amber-300 font-bold block">SURVEY_BOUNDARY</span>
                <span className="text-slate-400 text-[10px]">Closed parcel polyline</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-rose-400 font-bold block">SURVEY_EDGE</span>
                <span className="text-slate-400 text-[10px]">Red statutory inset edging</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-yellow-300 font-bold block">BEACONS</span>
                <span className="text-slate-400 text-[10px]">Corner circular markers</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-emerald-400 font-bold block">BEACON_LABELS</span>
                <span className="text-slate-400 text-[10px]">Outward beacon names</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-cyan-400 font-bold block">BEARINGS_DISTANCES</span>
                <span className="text-slate-400 text-[10px]">Boundary edge annotations</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-300 font-bold block">GRID_NET</span>
                <span className="text-slate-400 text-[10px]">1,000 ft grid &amp; ticks</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-purple-400 font-bold block">TABLE</span>
                <span className="text-slate-400 text-[10px]">Plan Data schedule</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-pink-400 font-bold block">DIAGRAM</span>
                <span className="text-slate-400 text-[10px]">Diagram of Survey rays</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between select-none">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Pure vanilla AutoLISP &bull; Compatible with AutoCAD, Civil 3D, BricsCAD, ZWCAD, Carlson</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadZip}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download ITACAD Suite</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
