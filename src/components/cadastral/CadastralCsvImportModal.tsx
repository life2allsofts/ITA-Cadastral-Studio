import React, { useState, useMemo, useEffect } from 'react';
import {
  FileSpreadsheet,
  X,
  AlertTriangle,
  CheckCircle2,
  Upload,
  Compass,
  Sparkles,
} from 'lucide-react';
import { CadastralPaperSize } from '../../utils/cadastralPlan';
import { inspectRawCsvRows, RawParsedCsvRow } from '../../utils/parsers';
import { SAMPLE_GHANA_GRID_CSV } from '../../data/sampleDatasets';

export const PAPER_SIZES: { id: CadastralPaperSize; label: string; gridDesc: string; ticksDesc: string }[] = [
  { id: 'A4', label: 'A4 Canvas', gridDesc: '1×1 Grid', ticksDesc: '4 Corner Ticks' },
  { id: 'A3', label: 'A3 Canvas', gridDesc: '2×2 Grid', ticksDesc: '9 Grid Ticks' },
  { id: 'A2', label: 'A2 Canvas', gridDesc: '3×3 Grid', ticksDesc: '16 Grid Ticks' },
  { id: 'A1', label: 'A1 Canvas', gridDesc: '5×5 Grid', ticksDesc: '36 Grid Ticks' },
  { id: 'A0', label: 'A0 Canvas', gridDesc: '7×7 Grid', ticksDesc: '64 Grid Ticks' },
];

interface CadastralCsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyImport: (
    csvText: string,
    paperSize: CadastralPaperSize,
    scaleRatio: number,
    gridInterval: number,
    controlPointIndex?: number | null
  ) => void;
  initialPaperSize?: CadastralPaperSize;
  initialScaleRatio?: number;
  initialGridInterval?: number;
  errorMessage?: string | null;
  successMessage?: string | null;
}

export const CadastralCsvImportModal: React.FC<CadastralCsvImportModalProps> = ({
  isOpen,
  onClose,
  onApplyImport,
  initialPaperSize = 'A4',
  initialScaleRatio = 2500,
  initialGridInterval = 1000,
  errorMessage = null,
  successMessage = null,
}) => {
  const [importCsvText, setImportCsvText] = useState<string>(SAMPLE_GHANA_GRID_CSV);
  const [importPaperSize, setImportPaperSize] = useState<CadastralPaperSize>(initialPaperSize);
  const [importScaleRatio, setImportScaleRatio] = useState<number>(initialScaleRatio);
  const [importGridInterval, setImportGridInterval] = useState<number>(initialGridInterval);
  const [selectedControlIdx, setSelectedControlIdx] = useState<number | null | undefined>(undefined);
  const [localError, setLocalError] = useState<string | null>(null);

  const previewRows = useMemo<RawParsedCsvRow[]>(() => {
    try {
      return inspectRawCsvRows(importCsvText);
    } catch {
      return [];
    }
  }, [importCsvText]);

  useEffect(() => {
    if (previewRows.length === 0) {
      setSelectedControlIdx(undefined);
    } else if (typeof selectedControlIdx === 'number' && selectedControlIdx >= previewRows.length) {
      setSelectedControlIdx(undefined);
    }
  }, [previewRows.length, selectedControlIdx]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        setImportCsvText(text);
        setSelectedControlIdx(undefined);
        setLocalError(null);
      }
    };
    reader.readAsText(file);
  };

  const handleImportClick = () => {
    if (!importCsvText.trim()) {
      setLocalError('Please enter or upload CSV data.');
      return;
    }
    setLocalError(null);
    onApplyImport(importCsvText, importPaperSize, importScaleRatio, importGridInterval, selectedControlIdx);
  };

  const activeError = localError || errorMessage;

  return (
    <div className="fixed inset-0 z-[1000002] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl z-10 flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">Import Survey CSV to Plan</h3>
              <p className="text-xs text-slate-400">
                Paste or upload CSV survey coordinates. Automatically calculates boundary schedule, tie lines, and grid.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {activeError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{activeError}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* CSV Upload & Textarea */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-300">Survey CSV / Coordinate Text</label>
              <div className="flex items-center gap-2">
                <label className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] font-semibold rounded-lg border border-slate-700 cursor-pointer flex items-center gap-1 transition-colors">
                  <Upload className="w-3 h-3 text-emerald-400" />
                  <span>Choose CSV File</span>
                  <input
                    type="file"
                    accept=".csv,.txt,.tsv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setImportCsvText(SAMPLE_GHANA_GRID_CSV);
                    setLocalError(null);
                  }}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-semibold rounded-lg border border-slate-700 cursor-pointer transition-colors"
                >
                  Load Sample
                </button>
              </div>
            </div>
            <textarea
              rows={7}
              value={importCsvText}
              onChange={(e) => {
                setImportCsvText(e.target.value);
                setSelectedControlIdx(undefined);
              }}
              placeholder="name,easting,northing,description..."
              className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-3 font-mono text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Control Point Selection for Plan Data Table Row 1 */}
          {previewRows.length > 0 && (
            <div className="bg-slate-950 border border-amber-500/30 rounded-2xl p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-amber-400" />
                  <span>Control Point (Row 1 in Plan Data Table):</span>
                </label>
                <span className="text-[10px] text-slate-400 font-mono">
                  {previewRows.length} CSV point(s)
                </span>
              </div>
              <select
                value={selectedControlIdx === undefined ? 'auto' : selectedControlIdx === null ? 'none' : String(selectedControlIdx)}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'auto') setSelectedControlIdx(undefined);
                  else if (val === 'none') setSelectedControlIdx(null);
                  else setSelectedControlIdx(Number(val));
                }}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-amber-400"
              >
                <option value="auto">Auto-detect Control Station from CSV</option>
                <option value="none">None (Plot Corners Only)</option>
                {previewRows.map((row) => (
                  <option key={row.index} value={String(row.index)}>
                    Point #{row.index + 1}: {row.beaconName} (N: {row.northing.toFixed(2)}, E: {row.easting.toFixed(2)})
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-400">
                Selected point appears on Row 1 of the Plan Data Table (from Control Point to First Corner).
              </p>
            </div>
          )}

          {/* Target Paper Size & Scale Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Paper Size Selector */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 space-y-2">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-amber-400" /> Target Paper Format
              </label>
              <div className="grid grid-cols-5 gap-1">
                {PAPER_SIZES.map((p) => {
                  const isSel = importPaperSize === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setImportPaperSize(p.id)}
                      className={`py-1.5 px-1 rounded-xl text-center border text-xs font-bold transition-all cursor-pointer ${
                        isSel
                          ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                          : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800'
                      }`}
                    >
                      <div>{p.id}</div>
                      <div className={`text-[8px] font-normal ${isSel ? 'text-slate-900' : 'text-slate-400'}`}>
                        {p.id === 'A4' ? '1×1' : p.id === 'A3' ? '2×2' : p.id === 'A2' ? '3×3' : p.id === 'A1' ? '5×5' : '7×7'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scale Ratio & Grid Interval */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 space-y-2">
              <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                <span>Scale Ratio (1 : X)</span>
                <span className="text-[10px] text-amber-400 font-mono">Interval: {importGridInterval} ft</span>
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[1250, 2500, 5000].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setImportScaleRatio(s);
                      if (s === 1250) setImportGridInterval(500);
                      else if (s === 2500) setImportGridInterval(1000);
                      else if (s === 5000) setImportGridInterval(2000);
                    }}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      importScaleRatio === s
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm'
                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800'
                    }`}
                  >
                    1 : {s.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="border-t border-slate-800 pt-4 mt-4 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleImportClick}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-extrabold shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition-all cursor-pointer active:scale-95"
          >
            <Sparkles className="w-4 h-4" />
            <span>Import & Fit to {importPaperSize} Plan</span>
          </button>
        </div>
      </div>
    </div>
  );
};
