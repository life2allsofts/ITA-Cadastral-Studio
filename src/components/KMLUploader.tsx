import React, { useState } from 'react';
import { MapPin, Upload, RefreshCw, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import { MapDataset } from '../types';
import { parseKML } from '../utils/parsers';
import { SAMPLE_KML } from '../data/sampleDatasets';

interface KMLUploaderProps {
  onDatasetParsed: (dataset: MapDataset) => void;
}

export const KMLUploader: React.FC<KMLUploaderProps> = ({ onDatasetParsed }) => {
  const [kmlContent, setKmlContent] = useState<string>(SAMPLE_KML);
  const [filename, setFilename] = useState<string>('Ghana_Validation_Points.kml');
  const [error, setError] = useState<string | null>(null);

  const handleParse = () => {
    try {
      setError(null);
      const dataset = parseKML(kmlContent, filename);
      if (dataset.points.length === 0 && dataset.lines.length === 0) {
        setError('No placemarks or coordinate features found in KML.');
        return;
      }
      onDatasetParsed(dataset);
    } catch (err: any) {
      setError(err.message || 'Error parsing KML XML data.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setKmlContent(text);
      setFilename(file.name);
      setError(null);
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800 text-slate-100 p-4 space-y-4 overflow-y-auto">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-purple-400" />
          <div>
            <h3 className="font-extrabold text-sm text-white">KML / KMZ Importer</h3>
            <p className="text-[11px] text-slate-400">Google Earth geospatial feature parsing</p>
          </div>
        </div>

        <button
          onClick={() => {
            setKmlContent(SAMPLE_KML);
            setFilename('Ghana_Validation_Points.kml');
            setError(null);
          }}
          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-400 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Load Sample KML</span>
        </button>
      </div>

      <div className="relative border-2 border-dashed border-slate-800 hover:border-purple-500/50 rounded-2xl p-4 text-center transition-colors bg-slate-950/50">
        <input
          type="file"
          accept=".kml,.xml"
          onChange={handleFileUpload}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <Upload className="w-6 h-6 text-purple-400 mx-auto mb-1.5" />
        <p className="text-xs font-semibold text-slate-200">Click or Drag & Drop KML File</p>
        <p className="text-[10px] text-slate-500 mt-0.5">Parses Placemark points and LineStrings</p>
      </div>

      <div className="flex-1 min-h-[200px] flex flex-col rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-inner">
        <div className="bg-slate-900/80 px-3 py-1.5 border-b border-slate-800 text-[11px] font-mono text-slate-400">
          Raw KML Content Preview ({filename})
        </div>
        <textarea
          value={kmlContent}
          onChange={(e) => setKmlContent(e.target.value)}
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

      <button
        onClick={handleParse}
        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-400 hover:to-purple-500 text-white font-extrabold text-xs shadow-lg shadow-purple-500/20 transition-all flex items-center justify-center gap-2"
      >
        <Sparkles className="w-4 h-4 fill-white" />
        <span>Forge Map From KML</span>
      </button>
    </div>
  );
};
