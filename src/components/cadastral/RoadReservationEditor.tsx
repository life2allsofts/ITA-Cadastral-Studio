import React, { useMemo } from 'react';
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
  const handleAddRoad = (presetType: RoadReservationType = 'access') => {
    if (boundaryEdges.length === 0) return;

    // Pick first unused edge or first edge
    const usedEdgeKeys = new Set(roads.map((r) => `${r.fromBeaconId}-${r.toBeaconId}`));
    const freeEdge = boundaryEdges.find((e) => !usedEdgeKeys.has(`${e.fromId}-${e.toId}`)) || boundaryEdges[0];

    const preset = ROAD_PRESETS[presetType];
    const newRoad: RoadReservation = {
      id: `road_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: `${preset.name}`,
      type: presetType,
      fromBeaconId: freeEdge.fromId,
      toBeaconId: freeEdge.toId,
      widthFt: preset.defaultWidthFt,
      side: 'inner',
      color: preset.strokeColor,
      fillColor: preset.fillColor,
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
      // If type changed, apply preset colors and default width if not explicitly overwritten
      if (updates.type && updates.type !== r.type) {
        const preset = ROAD_PRESETS[updates.type];
        if (preset) {
          next.name = updates.name || preset.name;
          if (updates.widthFt === undefined) {
            next.widthFt = preset.defaultWidthFt;
          }
          next.color = preset.strokeColor;
          next.fillColor = preset.fillColor;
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
                Road Reservations & Right-of-Way
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-amber-400 font-semibold border border-slate-700">
                  {roads.length} {roads.length === 1 ? 'Road' : 'Roads'}
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Define access roads, main road setbacks, and drainage reservations along boundary edges with live offsets and area deductions.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleAddRoad('access')}
          disabled={boundaryEdges.length === 0}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Add Road Reservation</span>
        </button>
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
              Add road setbacks along any side of your parcel. The geometry engine will automatically compute perpendicular vector offsets, parallel reservation lines, and live net title area deductions.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => handleAddRoad('access')}
              className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add 50 ft Access Road</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddRoad('main')}
              className="px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add 100 ft Main Road</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddRoad('drainage')}
              className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add 15 ft Drainage</span>
            </button>
          </div>
        </div>
      )}

      {/* Road Cards List */}
      {roads.length > 0 && (
        <div className="space-y-4">
          {roads.map((road, idx) => {
            const geom = computeRoadGeometry(road, beacons);
            const presetConfig = ROAD_PRESETS[road.type] || ROAD_PRESETS.custom;
            const strokeColor = road.color || presetConfig.strokeColor;

            return (
              <div
                key={road.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm relative overflow-hidden transition-all hover:border-slate-700"
              >
                {/* Top Accent Strip with road color */}
                <div
                  className="absolute top-0 left-0 right-0 h-1"
                  style={{ backgroundColor: strokeColor }}
                />

                {/* Card Header: Road Title, Type & Delete Button */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center border border-slate-700">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={road.name}
                      onChange={(e) => handleUpdateRoad(road.id, { name: e.target.value })}
                      className="bg-slate-800/80 hover:bg-slate-800 focus:bg-slate-950 border border-slate-700 text-slate-100 font-bold text-sm px-3 py-1 rounded-xl outline-none focus:border-amber-400 transition-colors w-48 sm:w-60"
                      placeholder="Road Name"
                    />
                    <span
                      className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border uppercase tracking-wider"
                      style={{
                        backgroundColor: `${strokeColor}15`,
                        color: strokeColor,
                        borderColor: `${strokeColor}40`,
                      }}
                    >
                      {presetConfig.name}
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

                {/* Presets Quick-Pill Bar */}
                <div>
                  <label className="block text-slate-400 text-[11px] font-semibold uppercase tracking-wider mb-1.5">
                    Road Type Presets
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(ROAD_PRESETS) as RoadReservationType[]).map((pKey) => {
                      const p = ROAD_PRESETS[pKey];
                      const isSelected = road.type === pKey;
                      return (
                        <button
                          key={pKey}
                          type="button"
                          onClick={() =>
                            handleUpdateRoad(road.id, {
                              type: pKey,
                              name: p.name,
                              widthFt: p.defaultWidthFt,
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border ${
                            isSelected
                              ? 'bg-slate-800 text-white border-amber-400 shadow-sm'
                              : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: p.strokeColor }}
                          />
                          <span>{p.name}</span>
                          <span className="text-[10px] text-slate-500">({p.defaultWidthFt} ft)</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Main Configuration Grid: Edge, Width, Side */}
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
                      {boundaryEdges.map((edge, eIdx) => (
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
                        onClick={() => handleUpdateRoad(road.id, { side: 'inner' })}
                        className={`py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          road.side === 'inner'
                            ? 'bg-amber-500 text-slate-950 shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                        title="Inner Road: Reserved inside parcel right-of-way (deducted from title area)"
                      >
                        {road.side === 'inner' && <Check className="w-3 h-3" />}
                        <span>Inner</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateRoad(road.id, { side: 'outer' })}
                        className={`py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          road.side === 'outer'
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                        title="Outer Road: Reserved adjacent to parcel boundary (frontage easement, no area loss)"
                      >
                        {road.side === 'outer' && <Check className="w-3 h-3" />}
                        <span>Outer</span>
                      </button>
                    </div>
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
                        Offset & Side
                      </span>
                      <span className="font-semibold text-slate-200 mt-0.5 block">
                        {geom.widthFt} ft ({geom.side === 'inner' ? 'Inner / Right-of-Way' : 'Outer / Frontage'})
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider block">
                        Reserved Area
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
