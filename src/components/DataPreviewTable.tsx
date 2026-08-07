import React, { useState } from 'react';
import { Table as TableIcon, Search, Plus, Trash2, Edit2, MapPin, Check, X } from 'lucide-react';
import { MapDataset, MapPoint } from '../types';
import { wgs84ToGhanaGrid } from '../utils/ghanaGrid';

interface DataPreviewTableProps {
  dataset: MapDataset;
  onUpdateDataset: (updatedDataset: MapDataset) => void;
  onSelectPoint?: (point: MapPoint) => void;
  selectedPointId?: string;
}

export const DataPreviewTable: React.FC<DataPreviewTableProps> = ({
  dataset,
  onUpdateDataset,
  onSelectPoint,
  selectedPointId,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingPtId, setEditingPtId] = useState<string | null>(null);

  // Edit form state
  const [editName, setEditName] = useState('');
  const [editLat, setEditLat] = useState('');
  const [editLon, setEditLon] = useState('');

  // New point form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLat, setNewLat] = useState('5.590');
  const [newLon, setNewLon] = useState('-0.182');

  const filteredPoints = dataset.points.filter(
    (pt) =>
      pt.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pt.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDeletePoint = (ptId: string) => {
    const updatedPts = dataset.points.filter((p) => p.id !== ptId);
    onUpdateDataset({ ...dataset, points: updatedPts });
  };

  const handleStartEdit = (pt: MapPoint) => {
    setEditingPtId(pt.id);
    setEditName(pt.name);
    setEditLat(pt.lat.toString());
    setEditLon(pt.lon.toString());
  };

  const handleSaveEdit = (ptId: string) => {
    const latNum = parseFloat(editLat) || 0;
    const lonNum = parseFloat(editLon) || 0;
    const ghanaRes = wgs84ToGhanaGrid(latNum, lonNum);

    const updatedPts = dataset.points.map((p) => {
      if (p.id === ptId) {
        return {
          ...p,
          name: editName,
          lat: latNum,
          lon: lonNum,
          eastingFt: ghanaRes.eastingFt,
          northingFt: ghanaRes.northingFt,
        };
      }
      return p;
    });

    onUpdateDataset({ ...dataset, points: updatedPts });
    setEditingPtId(null);
  };

  const handleAddPoint = () => {
    if (!newName) return;
    const latNum = parseFloat(newLat) || 0;
    const lonNum = parseFloat(newLon) || 0;
    const ghanaRes = wgs84ToGhanaGrid(latNum, lonNum);

    const newPt: MapPoint = {
      id: `pt_${Date.now()}`,
      name: newName,
      lat: latNum,
      lon: lonNum,
      eastingFt: ghanaRes.eastingFt,
      northingFt: ghanaRes.northingFt,
      color: '#ef4444',
      markerStyle: 'circle',
    };

    onUpdateDataset({ ...dataset, points: [...dataset.points, newPt] });
    setNewName('');
    setShowAddForm(false);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800 text-slate-100 p-4 space-y-4 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <TableIcon className="w-5 h-5 text-blue-400" />
          <div>
            <h3 className="font-extrabold text-sm text-white">Data Inspector Table</h3>
            <p className="text-[11px] text-slate-400">{dataset.points.length} Spatial Records Loaded</p>
          </div>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-2.5 py-1 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 text-xs font-semibold border border-blue-500/40 flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Point</span>
        </button>
      </div>

      {/* Add Point Drawer Form */}
      {showAddForm && (
        <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
          <span className="text-xs font-bold text-amber-400">Add New Geospatial Point</span>
          <div className="grid grid-cols-1 gap-2 text-xs">
            <input
              type="text"
              placeholder="Point Label (e.g., Kumasi Station)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-white outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="any"
                placeholder="Lat (°N)"
                value={newLat}
                onChange={(e) => setNewLat(e.target.value)}
                className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono outline-none"
              />
              <input
                type="number"
                step="any"
                placeholder="Lon (°W)"
                value={newLon}
                onChange={(e) => setNewLon(e.target.value)}
                className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1 rounded-lg bg-slate-800 text-slate-400 text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleAddPoint}
                className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs"
              >
                Save Point
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
        <input
          type="text"
          placeholder="Search points by name or ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none focus:ring-2 focus:ring-blue-500/50"
        />
      </div>

      {/* Table Container */}
      <div className="flex-1 overflow-x-auto overflow-y-auto rounded-2xl bg-slate-950 border border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-900/90 text-slate-400 font-semibold uppercase text-[10px] tracking-wider border-b border-slate-800 sticky top-0">
            <tr>
              <th className="p-2.5">#</th>
              <th className="p-2.5">Name / Label</th>
              <th className="p-2.5 font-mono">WGS84 (Lat, Lon)</th>
              <th className="p-2.5 font-mono text-emerald-400">Ghana Grid (E, N ft)</th>
              <th className="p-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {filteredPoints.map((pt, idx) => {
              const isEditing = editingPtId === pt.id;
              const isSelected = selectedPointId === pt.id;

              return (
                <tr
                  key={pt.id}
                  onClick={() => onSelectPoint && onSelectPoint(pt)}
                  className={`hover:bg-slate-900/60 transition-colors cursor-pointer ${
                    isSelected ? 'bg-blue-500/10 border-l-2 border-blue-500' : ''
                  }`}
                >
                  <td className="p-2.5 font-mono text-slate-500 text-[11px]">{idx + 1}</td>

                  <td className="p-2.5 font-medium text-slate-200">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="p-1 rounded bg-slate-800 border border-slate-700 text-xs text-white"
                      />
                    ) : (
                      <span className="font-semibold text-white">{pt.name}</span>
                    )}
                  </td>

                  <td className="p-2.5 font-mono text-slate-300 text-[11px]">
                    {isEditing ? (
                      <div className="flex gap-1">
                        <input
                          type="number"
                          step="any"
                          value={editLat}
                          onChange={(e) => setEditLat(e.target.value)}
                          className="w-16 p-1 rounded bg-slate-800 border border-slate-700 text-[11px]"
                        />
                        <input
                          type="number"
                          step="any"
                          value={editLon}
                          onChange={(e) => setEditLon(e.target.value)}
                          className="w-16 p-1 rounded bg-slate-800 border border-slate-700 text-[11px]"
                        />
                      </div>
                    ) : (
                      `${pt.lat.toFixed(4)}°, ${pt.lon.toFixed(4)}°`
                    )}
                  </td>

                  <td className="p-2.5 font-mono text-emerald-400 text-[11px]">
                    {pt.eastingFt && pt.northingFt
                      ? `${pt.eastingFt.toLocaleString()} E, ${pt.northingFt.toLocaleString()} N`
                      : 'Calculated'}
                  </td>

                  <td className="p-2.5 text-right">
                    {isEditing ? (
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => handleSaveEdit(pt.id)}
                          className="p-1 rounded bg-emerald-500 text-slate-950"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditingPtId(null)}
                          className="p-1 rounded bg-slate-800 text-slate-400"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartEdit(pt);
                          }}
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-amber-400"
                          title="Edit Row"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeletePoint(pt.id);
                          }}
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-red-400"
                          title="Delete Row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
