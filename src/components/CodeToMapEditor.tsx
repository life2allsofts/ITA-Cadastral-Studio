import React, { useState } from 'react';
import { Code, Sparkles, RefreshCw, CheckCircle2, AlertTriangle, FileCode, Play } from 'lucide-react';
import { MapDataset } from '../types';
import { parsePythonCode } from '../utils/parsers';
import { SAMPLE_PYTHON_CODE } from '../data/sampleDatasets';

interface CodeToMapEditorProps {
  onDatasetParsed: (dataset: MapDataset) => void;
}

export const CodeToMapEditor: React.FC<CodeToMapEditorProps> = ({ onDatasetParsed }) => {
  const [code, setCode] = useState<string>(SAMPLE_PYTHON_CODE);
  const [error, setError] = useState<string | null>(null);
  const [parsedPreview, setParsedPreview] = useState<{ pointCount: number; title: string } | null>(null);

  const handleParseCode = () => {
    try {
      setError(null);
      const dataset = parsePythonCode(code);

      if (dataset.points.length === 0) {
        setError('No coordinate points could be extracted. Check dictionary structures (e.g. {"name": "...", "lat": ..., "lon": ...})');
        return;
      }

      setParsedPreview({
        pointCount: dataset.points.length,
        title: dataset.metadata.figureTitle || dataset.title,
      });

      onDatasetParsed(dataset);
    } catch (err: any) {
      setError(err.message || 'Error parsing Python code snippet.');
    }
  };

  const handleLoadSample = () => {
    setCode(SAMPLE_PYTHON_CODE);
    setError(null);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800 text-slate-100 p-4 space-y-4 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Code className="w-5 h-5 text-amber-400" />
          <div>
            <h3 className="font-extrabold text-sm text-white">Code to Map (Python)</h3>
            <p className="text-[11px] text-slate-400">Paste Matplotlib or Folium code to generate maps</p>
          </div>
        </div>

        <button
          onClick={handleLoadSample}
          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Load Example</span>
        </button>
      </div>

      {/* Code Editor Box */}
      <div className="flex-1 min-h-[280px] flex flex-col rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-inner">
        <div className="bg-slate-900/80 px-3 py-2 border-b border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
          <span className="flex items-center gap-1.5">
            <FileCode className="w-4 h-4 text-amber-400" /> python_script.py
          </span>
          <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono">
            Matplotlib Parser
          </span>
        </div>

        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Paste python code with clusters or points array..."
          className="w-full flex-1 p-3 bg-transparent text-xs font-mono text-slate-200 outline-none resize-none leading-relaxed selection:bg-amber-500 selection:text-slate-950"
          spellCheck={false}
        />
      </div>

      {/* Parsing Status or Error */}
      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {parsedPreview && !error && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <span className="font-bold">{parsedPreview.pointCount} spatial points</span> detected
              <p className="text-[11px] text-slate-400 truncate max-w-[200px]">{parsedPreview.title}</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            Rendered
          </span>
        </div>
      )}

      {/* Parse & Forge Action Button */}
      <button
        onClick={handleParseCode}
        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 group hover:scale-[1.01]"
      >
        <Sparkles className="w-4 h-4 fill-slate-950 group-hover:rotate-12 transition-transform" />
        <span>Forge Interactive Map From Code</span>
      </button>
    </div>
  );
};
