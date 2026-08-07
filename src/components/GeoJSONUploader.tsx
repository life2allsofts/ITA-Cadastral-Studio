import React, { useState } from 'react';
import { Globe, Upload, RefreshCw, AlertTriangle, Sparkles } from 'lucide-react';
import { MapDataset } from '../types';
import { parseGeoJSON } from '../utils/parsers';

interface GeoJSONUploaderProps {
  onDatasetParsed: (dataset: MapDataset) => void;
}

const SAMPLE_GEOJSON = `{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": { "name": "Accra Regional Hub", "type": "Station" },
      "geometry": { "type": "Point", "coordinates": [-0.182, 5.590] }
    },
    {
      "type": "Feature",
      "properties": { "name": "Dodowa Validation Post", "type": "Pillar" },
      "geometry": { "type": "Point", "coordinates": [-0.093, 5.882] }
    },
    {
      "type": "Feature",
      "properties": { "name": "Sunyani Control Centre", "type": "Geodetic" },
      "geometry": { "type": "Point", "coordinates": [-2.335, 7.338] }
    }
  ]
}`;

export const GeoJSONUploader: React.FC<GeoJSONUploaderProps> = ({ onDatasetParsed }) => {
  const [geoJsonText, setGeoJsonText] = useState<string>(SAMPLE_GEOJSON);
  const [layerName, setLayerName] = useState<string>('GeoJSON Ghana Survey Layer');
  const [error, setError] = useState<string | null>(null);

  const handleParse = () => {
    try {
      setError(null);
      const dataset = parseGeoJSON(geoJsonText, layerName);
      if (dataset.points.length === 0 && dataset.lines.length === 0) {
        setError('No valid Point or LineString geometries found in GeoJSON.');
        return;
      }
      onDatasetParsed(dataset);
    } catch (err: any) {
      setError(err.message || 'Invalid GeoJSON format.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setGeoJsonText(text);
      setLayerName(file.name.replace('.geojson', '').replace('.json', ''));
      setError(null);
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800 text-slate-100 p-4 space-y-4 overflow-y-auto">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5 text-cyan-400" />
          <div>
            <h3 className="font-extrabold text-sm text-white">GeoJSON Layer Manager</h3>
            <p className="text-[11px] text-slate-400">Load or paste GeoJSON FeatureCollections</p>
          </div>
        </div>

        <button
          onClick={() => {
            setGeoJsonText(SAMPLE_GEOJSON);
            setLayerName('GeoJSON Ghana Survey Layer');
            setError(null);
          }}
          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Reset Sample</span>
        </button>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-300">Layer Name</label>
        <input
          type="text"
          value={layerName}
          onChange={(e) => setLayerName(e.target.value)}
          className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none focus:ring-2 focus:ring-cyan-500/50"
        />
      </div>

      <div className="relative border-2 border-dashed border-slate-800 hover:border-cyan-500/50 rounded-2xl p-4 text-center transition-colors bg-slate-950/50">
        <input
          type="file"
          accept=".geojson,.json"
          onChange={handleFileUpload}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <Upload className="w-6 h-6 text-cyan-400 mx-auto mb-1.5" />
        <p className="text-xs font-semibold text-slate-200">Click or Drag & Drop GeoJSON File</p>
      </div>

      <div className="flex-1 min-h-[180px] flex flex-col rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-inner">
        <div className="bg-slate-900/80 px-3 py-1.5 border-b border-slate-800 text-[11px] font-mono text-slate-400">
          GeoJSON Content Editor
        </div>
        <textarea
          value={geoJsonText}
          onChange={(e) => setGeoJsonText(e.target.value)}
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
        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 text-slate-950 font-extrabold text-xs shadow-lg shadow-cyan-500/20 transition-all flex items-center justify-center gap-2"
      >
        <Sparkles className="w-4 h-4 fill-slate-950" />
        <span>Forge Map From GeoJSON</span>
      </button>
    </div>
  );
};
