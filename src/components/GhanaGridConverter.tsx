import React, { useState } from 'react';
import { Compass, ArrowRightLeft, Plus, CheckCircle2, MapPin, Award, ExternalLink } from 'lucide-react';
import { ghanaGridToWGS84, wgs84ToGhanaGrid, RESEARCH_METADATA } from '../utils/ghanaGrid';
import { MapPoint, MapDataset } from '../types';

interface GhanaGridConverterProps {
  onAddPointToMap?: (point: MapPoint) => void;
}

export const GhanaGridConverter: React.FC<GhanaGridConverterProps> = ({ onAddPointToMap }) => {
  const [mode, setMode] = useState<'gridToWgs' | 'wgsToGrid'>('gridToWgs');

  // Input fields
  const [eastingInput, setEastingInput] = useState<string>('900000');
  const [northingInput, setNorthingInput] = useState<string>('114250');
  const [latInput, setLatInput] = useState<string>('5.590');
  const [lonInput, setLonInput] = useState<string>('-0.182');
  const [pointName, setPointName] = useState<string>('Ghana Grid Control Pillar');

  const [addedSuccess, setAddedSuccess] = useState(false);

  // Results
  const currentGridRes = ghanaGridToWGS84(parseFloat(eastingInput) || 0, parseFloat(northingInput) || 0);
  const currentWgsRes = wgs84ToGhanaGrid(parseFloat(latInput) || 0, parseFloat(lonInput) || 0);

  const handleAddPoint = () => {
    let newPt: MapPoint;

    if (mode === 'gridToWgs') {
      newPt = {
        id: `ghana_grid_pt_${Date.now()}`,
        name: pointName || 'Ghana Grid Pillar',
        lat: currentGridRes.lat,
        lon: currentGridRes.lon,
        eastingFt: currentGridRes.eastingFt,
        northingFt: currentGridRes.northingFt,
        color: '#10b981',
        markerStyle: 'circle',
      };
    } else {
      newPt = {
        id: `ghana_grid_pt_${Date.now()}`,
        name: pointName || 'WGS84 Calculated Point',
        lat: currentWgsRes.lat,
        lon: currentWgsRes.lon,
        eastingFt: currentWgsRes.eastingFt,
        northingFt: currentWgsRes.northingFt,
        color: '#f59e0b',
        markerStyle: 'circle',
      };
    }

    if (onAddPointToMap) {
      onAddPointToMap(newPt);
      setAddedSuccess(true);
      setTimeout(() => setAddedSuccess(false), 2500);
    }
  };

  const handlePreset = (presetName: string, easting: number, northing: number) => {
    setEastingInput(easting.toString());
    setNorthingInput(northing.toString());
    setPointName(presetName);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800 text-slate-100 p-4 space-y-4 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-amber-400" />
          <div>
            <h3 className="font-extrabold text-sm text-white">Ghana Grid Calculator</h3>
            <p className="text-[11px] text-slate-400">War Office EPSG:2136 Transformation Engine</p>
          </div>
        </div>

        <button
          onClick={() => setMode(mode === 'gridToWgs' ? 'wgsToGrid' : 'gridToWgs')}
          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
        >
          <ArrowRightLeft className="w-3.5 h-3.5" />
          <span>Switch Direction</span>
        </button>
      </div>

      {/* Mode Indicator Badge */}
      <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
          <span className="font-bold text-slate-200">
            {mode === 'gridToWgs' ? 'Ghana Grid (Ft) → WGS84 (Lat/Lon)' : 'WGS84 (Lat/Lon) → Ghana Grid (Ft)'}
          </span>
        </div>
        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
          EPSG:2136
        </span>
      </div>

      {/* Point Name Input */}
      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-300">Point / Pillar Name</label>
        <input
          type="text"
          value={pointName}
          onChange={(e) => setPointName(e.target.value)}
          className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none focus:ring-2 focus:ring-amber-500/50"
        />
      </div>

      {/* Preset Buttons */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-semibold text-slate-400">Quick Survey Control Presets:</label>
        <div className="flex flex-wrap gap-1.5">
          {[
            { name: 'Accra Survey Mark', e: 900000, n: 114250 },
            { name: 'Dodowa Pillar', e: 928500, n: 220400 },
            { name: 'Sunyani Station', e: 251300, n: 754200 },
            { name: 'Bui Dam Marker', e: 342100, n: 1051200 },
          ].map((p) => (
            <button
              key={p.name}
              onClick={() => handlePreset(p.name, p.e, p.n)}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-slate-300 border border-slate-700/80 transition-colors"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Inputs Form */}
      {mode === 'gridToWgs' ? (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Easting (Feet)</label>
            <input
              type="number"
              value={eastingInput}
              onChange={(e) => setEastingInput(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-amber-400 outline-none focus:ring-2 focus:ring-amber-500/50"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Northing (Feet)</label>
            <input
              type="number"
              value={northingInput}
              onChange={(e) => setNorthingInput(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-amber-400 outline-none focus:ring-2 focus:ring-amber-500/50"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Latitude (°N)</label>
            <input
              type="number"
              step="any"
              value={latInput}
              onChange={(e) => setLatInput(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-400 outline-none focus:ring-2 focus:ring-cyan-500/50"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Longitude (°E/W)</label>
            <input
              type="number"
              step="any"
              value={lonInput}
              onChange={(e) => setLonInput(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-400 outline-none focus:ring-2 focus:ring-cyan-500/50"
            />
          </div>
        </div>
      )}

      {/* Conversion Output Panel */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-slate-800 space-y-3 shadow-inner">
        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
          Calculated Output Coordinates
        </span>

        {mode === 'gridToWgs' ? (
          <div className="space-y-2 font-mono text-xs">
            <div className="flex justify-between items-center text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-slate-800">
              <span className="text-slate-400">Calculated Lat:</span>
              <span className="font-bold text-amber-300">{currentGridRes.lat}° N</span>
            </div>
            <div className="flex justify-between items-center text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-slate-800">
              <span className="text-slate-400">Calculated Lon:</span>
              <span className="font-bold text-amber-300">{currentGridRes.lon}° W</span>
            </div>
            <div className="flex justify-between items-center text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-slate-800">
              <span className="text-slate-400">Easting (Meters):</span>
              <span className="text-emerald-400 font-semibold">{currentGridRes.eastingM.toLocaleString()} m</span>
            </div>
            <div className="flex justify-between items-center text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-slate-800">
              <span className="text-slate-400">Northing (Meters):</span>
              <span className="text-emerald-400 font-semibold">{currentGridRes.northingM.toLocaleString()} m</span>
            </div>
          </div>
        ) : (
          <div className="space-y-2 font-mono text-xs">
            <div className="flex justify-between items-center text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-slate-800">
              <span className="text-slate-400">Ghana Easting (Feet):</span>
              <span className="font-bold text-emerald-400">{currentWgsRes.eastingFt.toLocaleString()} ft</span>
            </div>
            <div className="flex justify-between items-center text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-slate-800">
              <span className="text-slate-400">Ghana Northing (Feet):</span>
              <span className="font-bold text-emerald-400">{currentWgsRes.northingFt.toLocaleString()} ft</span>
            </div>
            <div className="flex justify-between items-center text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-slate-800">
              <span className="text-slate-400">Easting (Meters):</span>
              <span className="text-slate-300 font-semibold">{currentWgsRes.eastingM.toLocaleString()} m</span>
            </div>
            <div className="flex justify-between items-center text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-slate-800">
              <span className="text-slate-400">Northing (Meters):</span>
              <span className="text-slate-300 font-semibold">{currentWgsRes.northingM.toLocaleString()} m</span>
            </div>
          </div>
        )}
      </div>

      {/* Add Point Action */}
      <button
        onClick={handleAddPoint}
        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4 stroke-[3]" />
        <span>{addedSuccess ? 'Point Added to Map!' : 'Add Converted Point to Active Map'}</span>
      </button>

      {/* Research Citation Footer */}
      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-400 space-y-1">
        <p className="font-bold text-slate-300 flex items-center gap-1">
          <Award className="w-3.5 h-3.5 text-amber-400" /> Research Reference
        </p>
        <p className="leading-snug">{RESEARCH_METADATA.title}</p>
        <p className="text-[10px] text-amber-400 font-mono pt-0.5">DOI: {RESEARCH_METADATA.doi}</p>
      </div>
    </div>
  );
};
