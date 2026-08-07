import React, { useState } from 'react';
import { FileSpreadsheet, Upload, RefreshCw, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import { MapDataset } from '../types';
import { parseCSV } from '../utils/parsers';
import { SAMPLE_GHANA_GRID_CSV, SAMPLE_WGS84_CSV } from '../data/sampleDatasets';

interface CSVUploaderProps {
  onDatasetParsed: (dataset: MapDataset) => void;
}

export const CSVUploader: React.FC<CSVUploaderProps> = ({ onDatasetParsed }) => {
  const [csvContent, setCsvContent] = useState<string>(SAMPLE_GHANA_GRID_CSV);
  const [datasetTitle, setDatasetTitle] = useState<string>('Ghana Grid Control Survey Data');
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);

  const handleParse = () => {
    try {
      setError(null);
      const dataset = parseCSV(csvContent, datasetTitle);
      if (dataset.points.length === 0) {
        setError('No valid points could be extracted from CSV.');
        return;
      }
      setSuccessInfo(`Loaded ${dataset.points.length} points (${dataset.metadata.crsUsed})`);
      onDatasetParsed(dataset);
    } catch (err: any) {
      setError(err.message || 'Error parsing CSV file.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setCsvContent(text);
      setDatasetTitle(file.name.replace('.csv', ''));
      setError(null);
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800 text-slate-100 p-4 space-y-4 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
          <div>
            <h3 className="font-extrabold text-sm text-white">CSV to Map</h3>
            <p className="text-[11px] text-slate-400">Import CSV with WGS84 or Ghana Grid columns</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setCsvContent(SAMPLE_GHANA_GRID_CSV);
              setDatasetTitle('Ghana Grid Control Points');
              setError(null);
            }}
            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 text-[11px] font-semibold border border-slate-700 transition-colors"
            title="Load Ghana Grid Northing/Easting CSV"
          >
            Sample Ghana Grid
          </button>
          <button
            onClick={() => {
              setCsvContent(SAMPLE_WGS84_CSV);
              setDatasetTitle('WGS84 Clusters CSV');
              setError(null);
            }}
            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 text-[11px] font-semibold border border-slate-700 transition-colors"
            title="Load WGS84 Lat/Lng CSV"
          >
            Sample WGS84
          </button>
        </div>
      </div>

      {/* Dataset Title Field */}
      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-300">Dataset Name / Figure Title</label>
        <input
          type="text"
          value={datasetTitle}
          onChange={(e) => setDatasetTitle(e.target.value)}
          className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none focus:ring-2 focus:ring-emerald-500/50"
        />
      </div>

      {/* File Dropzone */}
      <div className="relative border-2 border-dashed border-slate-800 hover:border-emerald-500/50 rounded-2xl p-4 text-center transition-colors bg-slate-950/50">
        <input
          type="file"
          accept=".csv,.txt"
          onChange={handleFileUpload}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <Upload className="w-6 h-6 text-emerald-400 mx-auto mb-1.5" />
        <p className="text-xs font-semibold text-slate-200">Click or Drag & Drop CSV File</p>
        <p className="text-[10px] text-slate-500 mt-0.5">Supports headers: lat, lon OR northing, easting</p>
      </div>

      {/* CSV Raw Textarea */}
      <div className="flex-1 min-h-[180px] flex flex-col rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-inner">
        <div className="bg-slate-900/80 px-3 py-1.5 border-b border-slate-800 text-[11px] font-mono text-slate-400">
          Raw CSV Data Preview
        </div>
        <textarea
          value={csvContent}
          onChange={(e) => setCsvContent(e.target.value)}
          className="w-full flex-1 p-3 bg-transparent text-xs font-mono text-slate-200 outline-none resize-none leading-relaxed"
          spellCheck={false}
        />
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successInfo && !error && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successInfo}</span>
        </div>
      )}

      {/* Action Button */}
      <button
        onClick={handleParse}
        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 group"
      >
        <Sparkles className="w-4 h-4 fill-slate-950" />
        <span>Forge Map From CSV</span>
      </button>
    </div>
  );
};
