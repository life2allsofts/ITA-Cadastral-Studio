import React, { useState, useMemo } from 'react';
import {
  Route,
  Plus,
  Trash2,
  Sliders,
  Check,
  Compass,
  Ruler,
  Maximize2,
  Info,
  ArrowRight,
  Shield,
  Layers,
  Tag,
  ArrowLeftRight,
  EyeOff,
  Eye,
  Eraser,
  Sparkles,
} from 'lucide-react';
import {
  CadastralPlanConfig,
  RoadReservation,
  RoadReservationType,
  RoadOffsetSide,
  ROAD_PRESETS,
  computeRoadGeometry,
  computeRoadAreaBreakdown,
  calculateBearingAndDistance,
  getEffectiveRoadLabel,
} from '../../utils/cadastralPlan';

interface RoadReservationEditorProps {
  config: CadastralPlanConfig;
  onUpdateConfig: (updated: Partial<CadastralPlanConfig>) => void;
}

export const RoadReservationEditor: React.FC<RoadReservationEditorProps> = ({
  config,
  onUpdateConfig,
}) => {
  const beacons = config.beacons || [];
  const roads = config.roads || [];
  const [showIndependentExt, setShowIndependentExt] = useState<Record<string, boolean>>({});

  // Compute consecutive parcel boundary edges: P1->P2, P2->P3, ..., Pn->P1
  const boundaryEdges = useMemo(() => {
    if (beacons.length < 2) return [];
    const n = beacons.length;
    const edges: {
      fromId: string;
      toId: string;
      fromName: string;
      toName: string;
      lengthFt: number;
      bearingFormatted: string;
    }[] = [];

    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const b1 = beacons[i];
      const b2 = beacons[j];
      const { distanceFt, bearingFormatted } = calculateBearingAndDistance(
        b1.eastingFt,
        b1.northingFt,
        b2.eastingFt,
        b2.northingFt
      );
      edges.push({
        fromId: b1.id,
        toId: b2.id,
        fromName: b1.name,
        toName: b2.name,
        lengthFt: distanceFt,
        bearingFormatted,
      });
    }
    return edges;
  }, [beacons]);

  // Area breakdown
  const areaBreakdown = useMemo(() => {
    return computeRoadAreaBreakdown(beacons, roads);
  }, [beacons, roads]);

  // Add new road reservation
  const handleAddRoad = (presetType: RoadReservationType = 'access', isUrban = false) => {
    if (boundaryEdges.length === 0) return;

    // Pick first unused edge or first edge
    const usedEdgeKeys = new Set(roads.map((r) => `${r.fromBeaconId}-${r.toBeaconId}`));
    const freeEdge = boundaryEdges.find((e) => !usedEdgeKeys.has(`${e.fromId}-${e.toId}`)) || boundaryEdges[0];

    const preset = ROAD_PRESETS[presetType];
    const newRoad: RoadReservation = {
      id: `road_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: isUrban ? 'RING ROAD CENTRAL' : '',
      type: presetType,
      fromBeaconId: freeEdge.fromId,
      toBeaconId: freeEdge.toId,
      widthFt: preset.defaultWidthFt,
      side: 'outer', // Outer adjacent road frontage by default
      color: '#0f172a',
      fillColor: 'transparent',
      roadCategory: isUrban ? 'urban' : 'proposed',
      label: isUrban ? 'RING ROAD CENTRAL' : '',
      extensionFt: 0, // Default: Ends at plot boundary
      extendStartFt: 0,
      extendEndFt: 0,
      showCenterline: false,
    };

    onUpdateConfig({
      roads: [...roads, newRoad],
    });
  };

  // Update specific road
  const handleUpdateRoad = (roadId: string, updates: Partial<RoadReservation>) => {
    const updated = roads.map((r) => {
      if (r.id !== roadId) return r;
      const next = { ...r, ...updates };

      // Keep name and label synchronized if either is modified
      if (updates.label !== undefined && updates.name === undefined) {
        next.name = updates.label;
      } else if (updates.name !== undefined && updates.label === undefined) {
        next.label = updates.name;
      }

      // If type changed, apply preset default width if not explicitly provided
      if (updates.type && updates.type !== r.type) {
        const preset = ROAD_PRESETS[updates.type];
        if (preset && updates.widthFt === undefined) {
          next.widthFt = preset.defaultWidthFt;
        }
      }
      return next;
    });

    onUpdateConfig({ roads: updated });
  };

  // Remove road
  const handleRemoveRoad = (roadId: string) => {
    onUpdateConfig({
      roads: roads.filter((r) => r.id !== roadId),
    });
  };

  return (
    <div className="no-print space-y-6 max-w-4xl mx-auto animate-in fade-in duration-150 pb-8">
      {/* Header Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Route className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                Road Reservations & Setbacks
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-amber-400 font-semibold border border-slate-700">
                  {roads.length} {roads.length === 1 ? 'Road' : 'Roads'}
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Lands Commission standard: Line and space without color fill. No forced labels. Continuous extension past plot corners or flush termination.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleAddRoad('access', false)}
            disabled={boundaryEdges.length === 0}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
            title="Add a proposed road (line and space, no label)"
          >
            <Plus className="w-4 h-4" />
            <span>Add Proposed Road</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddRoad('main', true)}
            disabled={boundaryEdges.length === 0}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 border border-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Add a named urban road with label"
          >
            <Tag className="w-3.5 h-3.5 text-blue-400" />
            <span>Add Urban Road</span>
          </button>
        </div>
      </div>

      {/* Lands Commission Standards Notice Banner */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            <strong>Lands Commission Cartographic Policy: </strong>
            Roads are drafted as a clean parallel line and space with <em>no color fill</em>. Proposed roads have <em>no text label</em>. Urban roads display only their gazetted road name.
          </span>
        </div>
      </div>

      {/* Empty State */}
      {roads.length === 0 && (
        <div className="bg-slate-900/60 border border-dashed border-slate-800 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-400 mx-auto flex items-center justify-center border border-amber-500/20">
            <Route className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-sm font-bold text-slate-200">No Road Reservations Defined</h3>
            <p className="text-xs text-slate-400 mt-1">
              Add road setbacks along any boundary side. The geometry engine computes the parallel road line, clear corridor space, and continuous extensions past corners according to Lands Commission specifications.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => handleAddRoad('access', false)}
              className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>50 ft Proposed Road (No Label)</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddRoad('main', true)}
              className="px-3 py-1.5 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border border-blue-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Tag className="w-3.5 h-3.5" />
              <span>100 ft Named Urban Road</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddRoad('service', false)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>30 ft Service Road</span>
            </button>
          </div>
        </div>
      )}

      {/* Road Cards List */}
      {roads.length > 0 && (
        <div className="space-y-4">
          {roads.map((road, idx) => {
            const geom = computeRoadGeometry(road, beacons);
            const isProposed = road.roadCategory === 'proposed' || (!road.label && road.roadCategory !== 'urban');
            const currentLabel = getEffectiveRoadLabel(road);
            const currentExtension = road.extensionFt || 0;
            const isContinuous = currentExtension > 0 || (road.extendStartFt || 0) > 0 || (road.extendEndFt || 0) > 0;
            const isIndep = showIndependentExt[road.id] || false;

            return (
              <div
                key={road.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm relative overflow-hidden transition-all hover:border-slate-700"
              >
                {/* Top Accent Strip */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500/60" />

                {/* Card Header: Road Number, Status Badges & Delete Button */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="w-6 h-6 rounded-full bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center border border-slate-700">
                      {idx + 1}
                    </span>

                    {/* Classification Status Badge */}
                    {isProposed ? (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border bg-emerald-500/10 text-emerald-400 border-emerald-500/30 flex items-center gap-1">
                        <EyeOff className="w-3 h-3" />
                        <span>Proposed Road (No Label)</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border bg-blue-500/10 text-blue-400 border-blue-500/30 flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        <span>Urban Road: &ldquo;{currentLabel || 'UNNAMED'}&rdquo;</span>
                      </span>
                    )}

                    {/* Continuity Status Badge */}
                    {isContinuous ? (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border bg-purple-500/10 text-purple-300 border-purple-500/30 flex items-center gap-1">
                        <ArrowLeftRight className="w-3 h-3" />
                        <span>Continuous Road (+{currentExtension} ft)</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border bg-slate-800 text-slate-400 border-slate-700">
                        Ends at Plot
                      </span>
                    )}

                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-800/80 text-amber-300 border border-slate-700">
                      {road.widthFt} ft {road.side === 'inner' ? 'Inner' : 'Outer'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveRoad(road.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    title="Delete this road reservation"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* 1. ROAD CLASSIFICATION & LABELING SECTION (Lands Commission Standard) */}
                <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-slate-300 text-xs font-bold flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-amber-400" />
                      <span>Road Classification & Labeling (Lands Commission)</span>
                    </label>
                    <span className="text-[11px] text-slate-500">
                      No automated text like &quot;ACCESS ROAD - 50 feet road&quot;
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {/* Option A: Proposed Road (No Label) */}
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateRoad(road.id, {
                          roadCategory: 'proposed',
                          label: '',
                          name: '',
                        })
                      }
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isProposed
                          ? 'bg-emerald-500/10 border-emerald-500/50 text-slate-100 shadow-sm'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs flex items-center gap-1.5 text-emerald-400">
                          <EyeOff className="w-3.5 h-3.5" />
                          Proposed Road
                        </span>
                        {isProposed && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        Line & space only. <strong>No text label is drawn</strong> on the plan.
                      </p>
                    </button>

                    {/* Option B: Urban Road (With Name) */}
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateRoad(road.id, {
                          roadCategory: 'urban',
                          label: road.label || road.name || 'RING ROAD CENTRAL',
                          name: road.label || road.name || 'RING ROAD CENTRAL',
                        })
                      }
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        !isProposed
                          ? 'bg-blue-500/10 border-blue-500/50 text-slate-100 shadow-sm'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs flex items-center gap-1.5 text-blue-400">
                          <Tag className="w-3.5 h-3.5" />
                          Urban Road (Named)
                        </span>
                        {!isProposed && <Check className="w-3.5 h-3.5 text-blue-400" />}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        Surveyor enters official road name (e.g. &ldquo;RING ROAD CENTRAL&rdquo;).
                      </p>
                    </button>
                  </div>

                  {/* Urban Road Label Input & Clear Controls */}
                  {!isProposed && (
                    <div className="pt-1.5 space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            value={road.label || road.name || ''}
                            onChange={(e) =>
                              handleUpdateRoad(road.id, {
                                label: e.target.value,
                                name: e.target.value,
                              })
                            }
                            placeholder="Enter official urban road name (e.g. RING ROAD CENTRAL)"
                            className="w-full bg-slate-900 border border-slate-700 text-slate-100 font-bold text-xs rounded-xl px-3 py-2 outline-none focus:border-blue-400 transition-colors uppercase"
                          />
                        </div>

                        {/* Delete / Clear Label Button */}
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateRoad(road.id, {
                              label: '',
                              name: '',
                              roadCategory: 'proposed',
                            })
                          }
                          className="px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                          title="Delete label and switch to proposed road with no label"
                        >
                          <Eraser className="w-3.5 h-3.5" />
                          <span>Delete Label</span>
                        </button>
                      </div>

                      {/* Quick Ghanaian Urban Road Name Presets */}
                      <div className="flex flex-wrap items-center gap-1 text-[11px]">
                        <span className="text-slate-500 mr-1">Suggestions:</span>
                        {['RING ROAD CENTRAL', 'ACCRA - TEMA MOTORWAY', 'LIBERATION ROAD', 'HIGH STREET', 'COMMERCIAL ROAD'].map(
                          (suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() =>
                                handleUpdateRoad(road.id, {
                                  label: suggestion,
                                  name: suggestion,
                                })
                              }
                              className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-mono transition-colors cursor-pointer border border-slate-700"
                            >
                              {suggestion}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. ROAD CONTINUITY & EXTENSION PAST PLOT CORNERS */}
                <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-slate-300 text-xs font-bold flex items-center gap-1.5">
                      <ArrowLeftRight className="w-3.5 h-3.5 text-purple-400" />
                      <span>Road Continuity & Boundary Extension</span>
                    </label>
                    <span className="text-[11px] text-slate-500">
                      Show if road continues past plot or terminates flush at boundary
                    </span>
                  </div>

                  {/* Mode Toggle: Ends at Plot vs Continuous Road */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateRoad(road.id, {
                          extensionFt: 0,
                          extendStartFt: 0,
                          extendEndFt: 0,
                        })
                      }
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        !isContinuous
                          ? 'bg-slate-800 border-amber-400 text-slate-100 shadow-sm'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs flex items-center gap-1.5 text-slate-200">
                          Ends at Plot Boundary
                        </span>
                        {!isContinuous && <Check className="w-3.5 h-3.5 text-amber-400" />}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        Extension = 0 ft. Road boundary line terminates flush at parcel corner beacons.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const nextExt = currentExtension > 0 ? currentExtension : 30;
                        handleUpdateRoad(road.id, {
                          extensionFt: nextExt,
                          extendStartFt: nextExt,
                          extendEndFt: nextExt,
                        });
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isContinuous
                          ? 'bg-purple-500/10 border-purple-500/50 text-slate-100 shadow-sm'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs flex items-center gap-1.5 text-purple-300">
                          Continuous Road
                        </span>
                        {isContinuous && <Check className="w-3.5 h-3.5 text-purple-400" />}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        Extends past plot corners to demonstrate an ongoing, continuous public road.
                      </p>
                    </button>
                  </div>

                  {/* Extension Distance Inputs & Stepper */}
                  {isContinuous && (
                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-slate-400 text-xs font-semibold">
                          Extension Distance:
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="0"
                            max="500"
                            step="5"
                            value={currentExtension}
                            onChange={(e) => {
                              const val = Math.max(0, parseFloat(e.target.value) || 0);
                              handleUpdateRoad(road.id, {
                                extensionFt: val,
                                extendStartFt: val,
                                extendEndFt: val,
                              });
                            }}
                            className="w-24 bg-slate-900 border border-slate-700 text-slate-100 text-xs font-bold rounded-lg px-2.5 py-1.5 outline-none focus:border-purple-400"
                          />
                          <span className="text-xs text-slate-400 font-mono">ft</span>
                        </div>

                        {/* Quick Distance Chips */}
                        <div className="flex items-center gap-1">
                          {[20, 30, 50, 100].map((dist) => (
                            <button
                              key={dist}
                              type="button"
                              onClick={() =>
                                handleUpdateRoad(road.id, {
                                  extensionFt: dist,
                                  extendStartFt: dist,
                                  extendEndFt: dist,
                                })
                              }
                              className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer border ${
                                currentExtension === dist
                                  ? 'bg-purple-600 text-white border-purple-400'
                                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border-slate-700'
                              }`}
                            >
                              {dist} ft
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setShowIndependentExt((prev) => ({
                              ...prev,
                              [road.id]: !prev[road.id],
                            }))
                          }
                          className="ml-auto text-[11px] text-purple-400 hover:text-purple-300 underline cursor-pointer"
                        >
                          {isIndep ? 'Uniform extension' : 'Asymmetric Start/End...'}
                        </button>
                      </div>

                      {/* Independent Start/End Extension Controls */}
                      {isIndep && (
                        <div className="grid grid-cols-2 gap-3 pt-2 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800 text-xs">
                          <div>
                            <label className="text-slate-400 text-[11px] block mb-1 font-semibold">
                              Extend Start past corner (ft)
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="500"
                              value={road.extendStartFt !== undefined ? road.extendStartFt : currentExtension}
                              onChange={(e) =>
                                handleUpdateRoad(road.id, {
                                  extendStartFt: Math.max(0, parseFloat(e.target.value) || 0),
                                })
                              }
                              className="w-full bg-slate-950 border border-slate-700 text-slate-100 text-xs font-bold rounded-lg px-2 py-1 outline-none focus:border-purple-400"
                            />
                          </div>
                          <div>
                            <label className="text-slate-400 text-[11px] block mb-1 font-semibold">
                              Extend End past corner (ft)
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="500"
                              value={road.extendEndFt !== undefined ? road.extendEndFt : currentExtension}
                              onChange={(e) =>
                                handleUpdateRoad(road.id, {
                                  extendEndFt: Math.max(0, parseFloat(e.target.value) || 0),
                                })
                              }
                              className="w-full bg-slate-950 border border-slate-700 text-slate-100 text-xs font-bold rounded-lg px-2 py-1 outline-none focus:border-purple-400"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 3. PARCEL EDGE, WIDTH & OFFSET SIDE */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                  {/* Parcel Edge Selector */}
                  <div>
                    <label className="block text-slate-400 text-xs font-semibold mb-1">
                      Parcel Edge
                    </label>
                    <select
                      value={`${road.fromBeaconId}|${road.toBeaconId}`}
                      onChange={(e) => {
                        const [fromId, toId] = e.target.value.split('|');
                        handleUpdateRoad(road.id, {
                          fromBeaconId: fromId,
                          toBeaconId: toId,
                        });
                      }}
                      className="w-full bg-slate-950 border border-slate-700 text-slate-100 text-xs rounded-xl px-3 py-2 outline-none focus:border-amber-400 transition-colors"
                    >
                      {boundaryEdges.map((edge) => (
                        <option
                          key={`${edge.fromId}-${edge.toId}`}
                          value={`${edge.fromId}|${edge.toId}`}
                        >
                          {edge.fromName} → {edge.toName} ({edge.lengthFt.toFixed(1)} ft)
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Road Width (ft) */}
                  <div>
                    <label className="block text-slate-400 text-xs font-semibold mb-1">
                      Road Width (ft)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        max="1000"
                        step="1"
                        value={road.widthFt}
                        onChange={(e) =>
                          handleUpdateRoad(road.id, {
                            widthFt: Math.max(1, parseFloat(e.target.value) || 1),
                          })
                        }
                        className="w-full bg-slate-950 border border-slate-700 text-slate-100 text-xs font-bold rounded-xl px-3 py-2 outline-none focus:border-amber-400 transition-colors"
                      />
                      <div className="flex gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateRoad(road.id, {
                              widthFt: Math.max(1, road.widthFt - 5),
                            })
                          }
                          className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold transition-colors cursor-pointer"
                          title="Decrease width by 5 ft"
                        >
                          -5
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateRoad(road.id, {
                              widthFt: road.widthFt + 5,
                            })
                          }
                          className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold transition-colors cursor-pointer"
                          title="Increase width by 5 ft"
                        >
                          +5
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Offset Side: Inner vs Outer */}
                  <div>
                    <label className="block text-slate-400 text-xs font-semibold mb-1">
                      Offset Direction
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                      <button
                        type="button"
                        onClick={() => handleUpdateRoad(road.id, { side: 'outer' })}
                        className={`py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          road.side === 'outer'
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                        title="Outer Road: Reserved adjacent to parcel boundary (frontage easement, no deeded area loss)"
                      >
                        {road.side === 'outer' && <Check className="w-3 h-3" />}
                        <span>Outer Frontage</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateRoad(road.id, { side: 'inner' })}
                        className={`py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          road.side === 'inner'
                            ? 'bg-amber-500 text-slate-950 shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                        title="Inner Road: Reserved inside parcel right-of-way (deducted from title area)"
                      >
                        {road.side === 'inner' && <Check className="w-3 h-3" />}
                        <span>Inner (Deducted)</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Preset Width Quick-Buttons */}
                <div>
                  <label className="block text-slate-400 text-[11px] font-semibold uppercase tracking-wider mb-1.5">
                    Statutory Width Presets
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(ROAD_PRESETS) as RoadReservationType[]).map((pKey) => {
                      const p = ROAD_PRESETS[pKey];
                      const isSelected = road.type === pKey && road.widthFt === p.defaultWidthFt;
                      return (
                        <button
                          key={pKey}
                          type="button"
                          onClick={() =>
                            handleUpdateRoad(road.id, {
                              type: pKey,
                              widthFt: p.defaultWidthFt,
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border ${
                            isSelected
                              ? 'bg-slate-800 text-white border-amber-400 shadow-sm'
                              : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <span>{p.name}</span>
                          <span className="text-[10px] text-slate-500">({p.defaultWidthFt} ft)</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Real-Time Live Geometry Telemetry */}
                {geom ? (
                  <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider block">
                        Frontage Length
                      </span>
                      <span className="font-semibold text-slate-200 flex items-center gap-1 mt-0.5">
                        <Ruler className="w-3.5 h-3.5 text-amber-400" />
                        {geom.lengthFt.toFixed(1)} ft
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider block">
                        Bearing (WCB)
                      </span>
                      <span className="font-semibold text-slate-200 flex items-center gap-1 mt-0.5">
                        <Compass className="w-3.5 h-3.5 text-blue-400" />
                        {geom.bearingFormatted}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider block">
                        Offset & Continuity
                      </span>
                      <span className="font-semibold text-slate-200 mt-0.5 block">
                        {geom.widthFt} ft ({geom.isExtended ? `Extended +${geom.extendStartFt + geom.extendEndFt} ft` : 'Ends at plot'})
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider block">
                        Reserved Footprint
                      </span>
                      <span className="font-semibold text-amber-300 mt-0.5 block">
                        {geom.acres.toFixed(3)} ac ({geom.sqFt.toLocaleString()} sq ft)
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-amber-400/80 bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5">
                    Selected beacons for this edge could not be found. Please select a valid edge.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Area Breakdown Summary Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 border-b border-slate-800 pb-2.5">
          <Layers className="w-4 h-4 text-amber-400" />
          <span>Cadastral Area Breakdown & Road Deductions</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Gross Area */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80">
            <span className="text-slate-400 text-xs font-semibold block mb-1">
              Gross Parcel Area
            </span>
            <div className="text-lg font-extrabold text-slate-100">
              {areaBreakdown.grossAcres.toFixed(3)} ac
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {areaBreakdown.grossSqFt.toLocaleString()} sq ft • {areaBreakdown.grossHectares.toFixed(3)} ha
            </div>
            <div className="text-[11px] text-slate-500 mt-2">
              Unadjusted survey polygon boundaries
            </div>
          </div>

          {/* Road Deductions */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80">
            <span className="text-amber-400 text-xs font-semibold block mb-1">
              Road Reservations
            </span>
            <div className="text-lg font-extrabold text-amber-400">
              {areaBreakdown.roadAcres.toFixed(3)} ac
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {areaBreakdown.roadSqFt.toLocaleString()} sq ft • {areaBreakdown.roadHectares.toFixed(3)} ha
            </div>
            <div className="text-[11px] text-slate-400 mt-2">
              Inner: <strong className="text-slate-200">{areaBreakdown.innerRoadAcres.toFixed(3)} ac</strong>
              {areaBreakdown.outerRoadAcres > 0 && (
                <> • Outer: <span className="text-slate-300">{areaBreakdown.outerRoadAcres.toFixed(3)} ac</span></>
              )}
            </div>
          </div>

          {/* Net Parcel Area */}
          <div className="bg-slate-950 p-4 rounded-xl border border-amber-500/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 px-2 py-0.5 bg-amber-500/20 text-amber-400 text-[10px] font-bold rounded-bl-lg border-l border-b border-amber-500/30">
              Title Holding
            </div>
            <span className="text-emerald-400 text-xs font-semibold block mb-1">
              Net Parcel Area
            </span>
            <div className="text-lg font-extrabold text-emerald-400">
              {areaBreakdown.netAcres.toFixed(3)} ac
            </div>
            <div className="text-xs text-slate-300 mt-0.5">
              {areaBreakdown.netSqFt.toLocaleString()} sq ft • {areaBreakdown.netHectares.toFixed(3)} ha
            </div>
            <div className="text-[11px] text-slate-400 mt-2">
              Gross Area minus Inner Rights-of-Way
            </div>
          </div>
        </div>

        {/* Survey & Mapping Division (SMD) Statutory Note */}
        <div className="flex items-start gap-2.5 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 text-xs text-slate-400">
          <Shield className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-slate-200 font-semibold">Lands Commission (SMD) Standards: </strong>
            Roads reserved inside the parcel boundary are marked as statutory rights-of-way and deducted from the gross title area. Outer road reservations indicate adjacent frontage and road alignments without reducing the owner’s deeded acreage.
          </div>
        </div>
      </div>
    </div>
  );
};
