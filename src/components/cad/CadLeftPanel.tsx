import React, { useState } from 'react';
import {
  FolderTree,
  Compass,
  CircleDot,
  Split,
  Activity,
  Sliders,
  Plus,
  Trash2,
  Check,
  RotateCcw,
  Sparkles,
  Layers,
  Ruler,
  FileSpreadsheet,
  Globe,
  ArrowRight,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  CadProject,
  CadBeacon,
  CadLine,
  CadParcel,
  CadAnnotation,
  BeaconSymbology,
} from '../../types/cadSurveyTypes';
import {
  calculateTraverseRadiation,
  calculateBowditchAdjustment,
  calculateInverseWithBackBearing,
  parseDMSInput,
  formatDMS,
  calculateBoundarySetbackPolygon,
  calculateParcelSubdivision,
  getAreaMultiUnits,
} from '../../utils/cogoTraverse';
import { generateElevationProfile } from '../../utils/elevationProfile';
import { ghanaGridToWGS84, wgs84ToGhanaGrid } from '../../utils/ghanaGrid';

interface CadLeftPanelProps {
  project: CadProject;
  activeTab: 'project' | 'cogo' | 'styles' | 'subdivision' | 'elevation' | 'properties';
  onSelectTab: (tab: 'project' | 'cogo' | 'styles' | 'subdivision' | 'elevation' | 'properties') => void;
  selectedElementId: string | null;
  selectedElementType: 'beacon' | 'line' | 'parcel' | 'annotation' | 'sheet' | null;
  onSelectElement: (type: 'beacon' | 'line' | 'parcel' | 'annotation' | 'sheet' | null, id: string | null) => void;
  onAddBeaconManual: (beacon: CadBeacon) => void;
  onUpdateBeacon: (beacon: CadBeacon) => void;
  onDeleteBeacon: (id: string) => void;
  onAddParcelFromBeacons: (name: string, beaconIds: string[]) => void;
  onAddLineManual: (line: CadLine) => void;
  onUpdateLine?: (line: CadLine) => void;
  onDeleteLine: (id: string) => void;
  onUpdateParcel?: (parcel: CadParcel) => void;
  onDeleteParcel: (id: string) => void;
  onUpdateAnnotation?: (annotation: CadAnnotation) => void;
  onDeleteAnnotation?: (id: string) => void;
  onApplySubdivision: (lots: { lotNumber: number; beacons: { name: string; eastingFt: number; northingFt: number }[]; areaAcres: number }[]) => void;
  onLogTerminal: (type: 'info' | 'cogo' | 'cmd' | 'error' | 'success', message: string, data?: any) => void;
  autoPrefix: string;
  onUpdateAutoPrefix: (prefix: string) => void;
  onClose?: () => void;
}

export const CadLeftPanel: React.FC<CadLeftPanelProps> = ({
  project,
  activeTab,
  onSelectTab,
  selectedElementId,
  selectedElementType,
  onSelectElement,
  onAddBeaconManual,
  onUpdateBeacon,
  onDeleteBeacon,
  onAddParcelFromBeacons,
  onAddLineManual,
  onUpdateLine,
  onDeleteLine,
  onUpdateParcel,
  onDeleteParcel,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onApplySubdivision,
  onLogTerminal,
  autoPrefix,
  onUpdateAutoPrefix,
  onClose,
}) => {
  // Manual Beacon Add form state
  const [newBeaconName, setNewBeaconName] = useState(`${autoPrefix}${project.nextBeaconNumber || 1}`);
  const [newBeaconEasting, setNewBeaconEasting] = useState('1311500.00');
  const [newBeaconNorthing, setNewBeaconNorthing] = useState('390500.00');
  const [newBeaconElev, setNewBeaconElev] = useState('85.00');
  const [newBeaconType, setNewBeaconType] = useState<BeaconSymbology>('concrete_pillar');

  // COGO Radiation form state
  const [cogoStartE, setCogoStartE] = useState('1311436.47');
  const [cogoStartN, setCogoStartN] = useState('390532.20');
  const [cogoBearingStr, setCogoBearingStr] = useState('89-15-30'); // or 89° 15' 30"
  const [cogoDistanceFt, setCogoDistanceFt] = useState('154.20');
  const [cogoStationName, setCogoStationName] = useState('TRV-1');

  // Bowditch Traverse List state
  const [bowditchLegs, setBowditchLegs] = useState<
    { id: string; name: string; bearingStr: string; distanceFt: number }[]
  >([
    { id: '1', name: 'ST-1 to ST-2', bearingStr: '89-30-00', distanceFt: 180.5 },
    { id: '2', name: 'ST-2 to ST-3', bearingStr: '179-45-15', distanceFt: 220.0 },
    { id: '3', name: 'ST-3 to ST-4', bearingStr: '270-15-45', distanceFt: 178.9 },
    { id: '4', name: 'ST-4 to ST-1', bearingStr: '359-55-10', distanceFt: 221.4 },
  ]);
  const [bowditchResult, setBowditchResult] = useState<any | null>(null);

  // Inverse state
  const [invBeacon1Id, setInvBeacon1Id] = useState<string>(project.beacons[0]?.id || '');
  const [invBeacon2Id, setInvBeacon2Id] = useState<string>(project.beacons[1]?.id || '');
  const [inverseResult, setInverseResult] = useState<any | null>(null);

  // Setback / Subdivision state
  const [setbackDistFt, setSetbackDistFt] = useState('50.0');
  const [setbackSide, setSetbackSide] = useState<'inside' | 'outside'>('inside');
  const [subdivLots, setSubdivLots] = useState(4);

  // Geodetic state
  const [geoEasting, setGeoEasting] = useState('1311436.47');
  const [geoNorthing, setGeoNorthing] = useState('390532.20');
  const [geoResult, setGeoResult] = useState<any | null>(null);

  // Handle manual beacon creation
  const handleCreateBeacon = () => {
    const e = parseFloat(newBeaconEasting);
    const n = parseFloat(newBeaconNorthing);
    const elev = parseFloat(newBeaconElev) || 0;
    if (isNaN(e) || isNaN(n)) return;

    const newBeacon: CadBeacon = {
      id: `beacon_${Date.now()}`,
      name: newBeaconName,
      eastingFt: e,
      northingFt: n,
      elevationM: elev,
      beaconType: newBeaconType,
    };

    onAddBeaconManual(newBeacon);
    onLogTerminal('success', `Created survey beacon: ${newBeaconName} at E:${e} N:${n}`);
    setNewBeaconName(`${autoPrefix}${(project.beacons.length + 2)}`);
  };

  // Handle COGO Radiation Calculation & Plotting
  const handleCalculateRadiation = () => {
    const startE = parseFloat(cogoStartE);
    const startN = parseFloat(cogoStartN);
    const dist = parseFloat(cogoDistanceFt);
    const dms = parseDMSInput(cogoBearingStr);

    if (isNaN(startE) || isNaN(startN) || isNaN(dist) || !dms) {
      onLogTerminal('error', 'Invalid COGO input values. Check Bearing (e.g. 124-30-15) and Distance.');
      return;
    }

    const { easting, northing, dE, dN } = calculateTraverseRadiation(
      startE,
      startN,
      dms.deg,
      dms.min,
      dms.sec,
      dist
    );

    const newStBeacon: CadBeacon = {
      id: `trv_${Date.now()}`,
      name: cogoStationName,
      eastingFt: easting,
      northingFt: northing,
      beaconType: 'control_station',
      description: `COGO radiation from (${startE}, ${startN})`,
    };

    onAddBeaconManual(newStBeacon);

    // Also create line segment
    const newLine: CadLine = {
      id: `line_trv_${Date.now()}`,
      startEasting: startE,
      startNorthing: startN,
      endEasting: easting,
      endNorthing: northing,
      lineType: 'traverse',
      distanceFt: dist,
      bearingDeg: dms.deg,
      bearingMin: dms.min,
      bearingSec: dms.sec,
      bearingFormatted: formatDMS(dms.deg, dms.min, dms.sec),
    };
    onAddLineManual(newLine);

    // Auto-update start coordinates for chain radiation
    setCogoStartE(easting.toFixed(2));
    setCogoStartN(northing.toFixed(2));
    setCogoStationName(`TRV-${parseInt(cogoStationName.replace(/\D/g, '') || '1', 10) + 1}`);

    onLogTerminal(
      'cogo',
      `COGO Radiation: Plotted ${cogoStationName} at E:${easting} N:${northing} (ΔE: ${dE}, ΔN: ${dN})`
    );
  };

  // Handle Bowditch adjustment computation
  const handleComputeBowditch = () => {
    const startE = parseFloat(cogoStartE);
    const startN = parseFloat(cogoStartN);
    const parsedStations = bowditchLegs.map((leg) => {
      const dms = parseDMSInput(leg.bearingStr) || { deg: 0, min: 0, sec: 0 };
      return {
        name: leg.name,
        deg: dms.deg,
        min: dms.min,
        sec: dms.sec,
        distanceFt: leg.distanceFt,
      };
    });

    const res = calculateBowditchAdjustment(parsedStations, startE, startN);
    setBowditchResult(res);
    onLogTerminal(
      'success',
      `Bowditch Adjustment Complete: Perimeter ${res.totalPerimeterFt} ft, Linear Misclosure ${res.linearMisclosureFt} ft, Precision ${res.precisionFormatted}`
    );
  };

  // Handle Inverse calculation between 2 beacons
  const handleComputeInverse = () => {
    const b1 = project.beacons.find((b) => b.id === invBeacon1Id);
    const b2 = project.beacons.find((b) => b.id === invBeacon2Id);
    if (!b1 || !b2) {
      onLogTerminal('info', 'Select two valid beacons for inverse calculation.');
      return;
    }

    const res = calculateInverseWithBackBearing(b1.eastingFt, b1.northingFt, b2.eastingFt, b2.northingFt);
    setInverseResult({ ...res, b1Name: b1.name, b2Name: b2.name });
    onLogTerminal(
      'cogo',
      `Inverse [${b1.name} → ${b2.name}]: Fwd Bearing ${res.forwardBearing}, Back Bearing ${res.backBearing}, Dist ${res.distanceFt} ft (${res.distanceM} m)`
    );
  };

  // Handle Parcel Boundary Setback generation
  const handleGenerateSetback = () => {
    const dist = parseFloat(setbackDistFt);
    if (isNaN(dist) || project.beacons.length < 3) {
      onLogTerminal('error', 'Need at least 3 beacons to calculate boundary setback buffer.');
      return;
    }

    const setbackPoints = calculateBoundarySetbackPolygon(project.beacons, dist, setbackSide);
    const n = setbackPoints.length;

    for (let i = 0; i < n; i++) {
      const cur = setbackPoints[i];
      const next = setbackPoints[(i + 1) % n];
      const setbackLine: CadLine = {
        id: `setback_line_${Date.now()}_${i}`,
        startEasting: cur.eastingFt,
        startNorthing: cur.northingFt,
        endEasting: next.eastingFt,
        endNorthing: next.northingFt,
        lineType: 'offset_setback',
        distanceFt: Math.round(
          Math.sqrt(
            Math.pow(next.eastingFt - cur.eastingFt, 2) + Math.pow(next.northingFt - cur.northingFt, 2)
          ) * 100
        ) / 100,
        color: '#38bdf8',
      };
      onAddLineManual(setbackLine);
    }

    onLogTerminal(
      'success',
      `Generated ${dist} ft ${setbackSide} building/road setback buffer boundary lines.`
    );
  };

  // Handle Parcel Subdivision
  const handleGenerateSubdivision = () => {
    if (project.beacons.length < 3) {
      onLogTerminal('error', 'Need a closed parcel to perform subdivision.');
      return;
    }

    const lots = calculateParcelSubdivision(project.beacons, subdivLots);
    onApplySubdivision(lots);
    onLogTerminal(
      'success',
      `Subdivided parcel into ${subdivLots} development lots. Each lot approx ${lots[0]?.areaAcres.toFixed(2)} Acres.`
    );
  };

  // Handle Geodetic Conversion
  const handleConvertGeodetic = () => {
    const e = parseFloat(geoEasting);
    const n = parseFloat(geoNorthing);
    if (isNaN(e) || isNaN(n)) return;
    const res = ghanaGridToWGS84(e, n, true);
    setGeoResult(res);
    onLogTerminal('info', `Ghana Grid to WGS84: Lat ${res.lat}°, Lon ${res.lon}° (E: ${res.eastingFt} ft, N: ${res.northingFt} ft)`);
  };

  const tabs: { id: 'project' | 'cogo' | 'styles' | 'subdivision' | 'elevation' | 'properties'; label: string; icon: any }[] = [
    { id: 'project', label: 'Explorer', icon: <FolderTree className="w-3.5 h-3.5 text-amber-400" /> },
    { id: 'cogo', label: 'COGO', icon: <Compass className="w-3.5 h-3.5 text-emerald-400" /> },
    { id: 'styles', label: 'Beacons', icon: <CircleDot className="w-3.5 h-3.5 text-cyan-400" /> },
    { id: 'subdivision', label: 'Lots/Setback', icon: <Split className="w-3.5 h-3.5 text-purple-400" /> },
    { id: 'elevation', label: 'Profile', icon: <Activity className="w-3.5 h-3.5 text-yellow-400" /> },
    { id: 'properties', label: 'Inspector', icon: <Sliders className="w-3.5 h-3.5 text-pink-400" /> },
  ];

  return (
    <div className="w-80 md:w-96 h-full bg-slate-900 border-r border-slate-800 flex flex-col z-30 shrink-0 text-xs text-slate-200">
      {/* Top Sidebar Tab Bar */}
      <div className="bg-slate-950/80 border-b border-slate-800 p-1 flex items-center justify-between overflow-x-auto scrollbar-none gap-1">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => onSelectTab(t.id)}
              className={`px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
            title="Hide panel"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Main Tab Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* TAB 1: PROJECT EXPLORER & QUICK BEACON ADD */}
        {activeTab === 'project' && (
          <div className="space-y-4">
            {/* Quick Add Beacon Card */}
            <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-amber-400 uppercase tracking-wider text-[10px]">
                  Add Survey Beacon
                </span>
                <span className="text-[10px] text-slate-500 font-mono">EPSG:2136</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Beacon ID</label>
                  <input
                    type="text"
                    value={newBeaconName}
                    onChange={(e) => setNewBeaconName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Symbology</label>
                  <select
                    value={newBeaconType}
                    onChange={(e) => setNewBeaconType(e.target.value as BeaconSymbology)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                  >
                    <option value="concrete_pillar">Pillar ⨂</option>
                    <option value="control_station">Control ▲</option>
                    <option value="iron_pin">Iron Pin 📍</option>
                    <option value="boundary_tree">Tree 🌲</option>
                    <option value="tbm">TBM ⊕</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Easting (ft)</label>
                  <input
                    type="text"
                    value={newBeaconEasting}
                    onChange={(e) => setNewBeaconEasting(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-emerald-400 font-mono focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Northing (ft)</label>
                  <input
                    type="text"
                    value={newBeaconNorthing}
                    onChange={(e) => setNewBeaconNorthing(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-cyan-400 font-mono focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <button
                onClick={handleCreateBeacon}
                className="w-full py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Place Beacon on Grid</span>
              </button>
            </div>

            {/* Tree View of Beacons */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                <span className="flex items-center gap-1.5">
                  <CircleDot className="w-3.5 h-3.5 text-amber-400" />
                  <span>Survey Beacons ({project.beacons.length})</span>
                </span>
                {project.beacons.length >= 3 && (
                  <button
                    onClick={() => onAddParcelFromBeacons('PARCEL-1', project.beacons.map((b) => b.id))}
                    className="text-[10px] font-bold text-pink-400 hover:text-pink-300 transition-colors"
                  >
                    + Form Parcel
                  </button>
                )}
              </div>

              <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
                {project.beacons.map((b) => (
                  <div
                    key={b.id}
                    onClick={() => onSelectElement('beacon', b.id)}
                    className={`p-2 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                      selectedElementType === 'beacon' && selectedElementId === b.id
                        ? 'bg-amber-500/20 border-amber-500/50 text-white'
                        : 'bg-slate-950/40 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div>
                      <div className="font-bold font-mono text-slate-100 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        {b.name}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        E: {b.eastingFt.toFixed(2)} | N: {b.northingFt.toFixed(2)}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteBeacon(b.id);
                      }}
                      className="p-1 text-slate-500 hover:text-red-400 transition-colors"
                      title="Delete Beacon"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Tree View of Parcels */}
            {project.parcels.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-pink-400" />
                  <span>Cadastral Parcels ({project.parcels.length})</span>
                </div>
                {project.parcels.map((p) => {
                  const units = getAreaMultiUnits(p.areaSqFt);
                  return (
                    <div
                      key={p.id}
                      onClick={() => onSelectElement('parcel', p.id)}
                      className={`p-2.5 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                        selectedElementType === 'parcel' && selectedElementId === p.id
                          ? 'bg-pink-500/20 border-pink-500/50 text-white'
                          : 'bg-slate-950/40 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-pink-300">{p.name}</div>
                        <div className="text-[10px] text-slate-300 font-semibold mt-0.5">
                          {units.acres} Acres ({units.hectares} Ha)
                        </div>
                        <div className="text-[9px] text-slate-400 font-mono">
                          {p.areaSqFt.toLocaleString()} sq ft • {p.beaconIds.length} vertices
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteParcel(p.id);
                        }}
                        className="p-1 text-slate-500 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: COGO & TRAVERSE COMPUTATION */}
        {activeTab === 'cogo' && (
          <div className="space-y-4">
            {/* Section 1: Bearing-Distance Radiation */}
            <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-2xl space-y-2.5">
              <span className="font-extrabold text-emerald-400 uppercase tracking-wider text-[10px]">
                Bearing-Distance Radiation
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">From Easting (ft)</label>
                  <input
                    type="text"
                    value={cogoStartE}
                    onChange={(e) => setCogoStartE(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">From Northing (ft)</label>
                  <input
                    type="text"
                    value={cogoStartN}
                    onChange={(e) => setCogoStartN(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Bearing (DMS or -)</label>
                  <input
                    type="text"
                    placeholder="e.g. 124-30-15"
                    value={cogoBearingStr}
                    onChange={(e) => setCogoBearingStr(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-amber-400 font-mono focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Distance (ft)</label>
                  <input
                    type="text"
                    value={cogoDistanceFt}
                    onChange={(e) => setCogoDistanceFt(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-cyan-400 font-mono focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">New Station Name</label>
                <input
                  type="text"
                  value={cogoStationName}
                  onChange={(e) => setCogoStationName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 font-mono focus:outline-none"
                />
              </div>

              <button
                onClick={handleCalculateRadiation}
                className="w-full py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Calculate & Plot Station</span>
              </button>
            </div>

            {/* Section 2: Bowditch Traverse Adjustment */}
            <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-cyan-400 uppercase tracking-wider text-[10px]">
                  Bowditch Loop Closure
                </span>
                <span className="text-[10px] text-slate-500">4-Leg Closed Loop</span>
              </div>

              <div className="space-y-1.5 text-[11px] font-mono">
                {bowditchLegs.map((leg, i) => (
                  <div key={leg.id} className="p-1.5 bg-slate-900/90 rounded-lg flex items-center justify-between">
                    <span className="text-slate-300 font-semibold">{leg.name}</span>
                    <span className="text-amber-400">{leg.bearingStr}</span>
                    <span className="text-cyan-300">{leg.distanceFt} ft</span>
                  </div>
                ))}
              </div>

              <button
                onClick={handleComputeBowditch}
                className="w-full py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Compute Misclosure & Bowditch</span>
              </button>

              {bowditchResult && (
                <div className="mt-2 p-2.5 bg-slate-900 border border-cyan-500/30 rounded-xl space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Perimeter:</span>
                    <span className="font-mono font-bold text-slate-100">{bowditchResult.totalPerimeterFt} ft</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Linear Misclosure:</span>
                    <span className="font-mono font-bold text-amber-400">{bowditchResult.linearMisclosureFt} ft</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Precision Ratio:</span>
                    <span className="font-mono font-bold text-emerald-400">{bowditchResult.precisionFormatted}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Section 3: Inverse Calculator */}
            <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-2xl space-y-2.5">
              <span className="font-extrabold text-yellow-400 uppercase tracking-wider text-[10px]">
                Inverse Calculations
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">From Beacon</label>
                  <select
                    value={invBeacon1Id}
                    onChange={(e) => setInvBeacon1Id(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
                  >
                    {project.beacons.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">To Beacon</label>
                  <select
                    value={invBeacon2Id}
                    onChange={(e) => setInvBeacon2Id(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
                  >
                    {project.beacons.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                onClick={handleComputeInverse}
                className="w-full py-1.5 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>Compute Inverse</span>
              </button>

              {inverseResult && (
                <div className="mt-2 p-2.5 bg-slate-900 border border-yellow-500/30 rounded-xl space-y-1 text-[11px] font-mono">
                  <div className="text-slate-300 font-bold">
                    {inverseResult.b1Name} → {inverseResult.b2Name}
                  </div>
                  <div className="text-amber-400">Fwd Bearing: {inverseResult.forwardBearing}</div>
                  <div className="text-slate-400">Back Bearing: {inverseResult.backBearing}</div>
                  <div className="text-emerald-400">
                    Distance: {inverseResult.distanceFt} ft ({inverseResult.distanceM} m)
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: BEACON STYLES & AUTO-NAMING */}
        {activeTab === 'styles' && (
          <div className="space-y-4">
            <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-2xl space-y-2.5">
              <span className="font-extrabold text-cyan-400 uppercase tracking-wider text-[10px]">
                Sequential Naming & Prefix
              </span>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Configure auto-incrementing beacon prefixes for rapid site surveys (e.g. SGA/2026/01 or BP 1).
              </p>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Prefix Pattern</label>
                <input
                  type="text"
                  value={autoPrefix}
                  onChange={(e) => onUpdateAutoPrefix(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-amber-400 font-mono focus:outline-none"
                />
              </div>
            </div>

            <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-2xl space-y-2.5">
              <span className="font-extrabold text-amber-400 uppercase tracking-wider text-[10px]">
                Beacon Symbology Guide
              </span>
              <div className="space-y-2">
                {[
                  { type: 'concrete_pillar', label: 'Standard Concrete Pillar (⨂)', desc: 'Official Lands Commission boundary mark' },
                  { type: 'control_station', label: 'Trig / Control Station (▲)', desc: 'Primary geodetic control point' },
                  { type: 'iron_pin', label: 'Iron Pin / Rod (❖)', desc: 'Secondary or temporary marker' },
                  { type: 'boundary_tree', label: 'Boundary Tree Mark', desc: 'Customary / natural boundary beacon' },
                  { type: 'tbm', label: 'Temporary Benchmark (⊕)', desc: 'Elevation reference benchmark' },
                ].map((s) => (
                  <div key={s.type} className="p-2 bg-slate-900/80 rounded-xl border border-slate-800">
                    <div className="font-bold text-slate-200">{s.label}</div>
                    <div className="text-[10px] text-slate-400">{s.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SUBDIVISION & SETBACKS */}
        {activeTab === 'subdivision' && (
          <div className="space-y-4">
            {/* Setback / Road Buffer */}
            <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-2xl space-y-2.5">
              <span className="font-extrabold text-cyan-400 uppercase tracking-wider text-[10px]">
                Road Buffer & Building Setback
              </span>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Generate right-of-way buffer lines or building setback limits directly from parcel edges.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Offset Distance (ft)</label>
                  <input
                    type="text"
                    value={setbackDistFt}
                    onChange={(e) => setSetbackDistFt(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-cyan-300 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Side</label>
                  <select
                    value={setbackSide}
                    onChange={(e) => setSetbackSide(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
                  >
                    <option value="inside">Inside (Building Setback)</option>
                    <option value="outside">Outside (Road Buffer)</option>
                  </select>
                </div>
              </div>
              <button
                onClick={handleGenerateSetback}
                className="w-full py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Generate Setback Lines</span>
              </button>
            </div>

            {/* Parcel Splitter */}
            <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-2xl space-y-2.5">
              <span className="font-extrabold text-purple-400 uppercase tracking-wider text-[10px]">
                Parcel Slicing & Subdivision
              </span>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Partition active parcel into equal development lots (e.g. 70×100 ft schemes).
              </p>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Number of Plots / Lots</label>
                <input
                  type="number"
                  min="2"
                  max="16"
                  value={subdivLots}
                  onChange={(e) => setSubdivLots(parseInt(e.target.value, 10) || 2)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-purple-300 font-mono"
                />
              </div>
              <button
                onClick={handleGenerateSubdivision}
                className="w-full py-1.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md"
              >
                <Split className="w-3.5 h-3.5" />
                <span>Split Parcel into {subdivLots} Lots</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 5: GEODETIC & ELEVATION PROFILE */}
        {activeTab === 'elevation' && (
          <div className="space-y-4">
            {/* Elevation Transect Profile */}
            <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-emerald-400 uppercase tracking-wider text-[10px]">
                  Elevation Cross-Section
                </span>
                <span className="text-[10px] text-slate-500">Transect Analysis</span>
              </div>

              {project.beacons.length >= 2 ? (
                (() => {
                  const profile = generateElevationProfile(project.beacons);
                  return (
                    <div className="space-y-2">
                      {/* Mini SVG Profile Graph */}
                      <div className="w-full h-28 bg-slate-900 rounded-xl p-2 border border-slate-800 relative overflow-hidden flex flex-col justify-end">
                        <svg className="w-full h-20 overflow-visible">
                          <polyline
                            fill="none"
                            stroke="#22c55e"
                            strokeWidth="2"
                            points={profile.points
                              .map((p, idx) => {
                                const xPct = (idx / (profile.points.length - 1 || 1)) * 280;
                                const yPx =
                                  70 -
                                  ((p.elevationM - profile.minElevationM) /
                                    (profile.elevationSpanM || 1)) *
                                    55;
                                return `${xPct},${yPx}`;
                              })
                              .join(' ')}
                          />
                          {profile.points.map((p, idx) => {
                            const xPct = (idx / (profile.points.length - 1 || 1)) * 280;
                            const yPx =
                              70 -
                              ((p.elevationM - profile.minElevationM) /
                                (profile.elevationSpanM || 1)) *
                                55;
                            return (
                              <circle key={idx} cx={xPct} cy={yPx} r="3" fill="#ffffff" stroke="#22c55e" strokeWidth="1.5" />
                            );
                          })}
                        </svg>
                        <div className="flex justify-between text-[9px] text-slate-400 font-mono">
                          <span>0+00 ({profile.points[0]?.elevationM}m)</span>
                          <span>End ({profile.points[profile.points.length - 1]?.elevationM}m)</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                        <div className="p-2 bg-slate-900 rounded-lg">
                          <span className="text-slate-400 block text-[9px]">Length:</span>
                          <span className="text-slate-100 font-bold">{profile.totalLengthFt} ft</span>
                        </div>
                        <div className="p-2 bg-slate-900 rounded-lg">
                          <span className="text-slate-400 block text-[9px]">Elev Span:</span>
                          <span className="text-emerald-400 font-bold">{profile.elevationSpanM} m</span>
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <p className="text-[11px] text-slate-400">Add at least 2 survey beacons to analyze elevation transect.</p>
              )}
            </div>

            {/* Geodetic Datum Converter */}
            <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-2xl space-y-2.5">
              <span className="font-extrabold text-yellow-400 uppercase tracking-wider text-[10px]">
                Datum Converter (Ghana Grid ⇄ WGS84)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Easting (ft)</label>
                  <input
                    type="text"
                    value={geoEasting}
                    onChange={(e) => setGeoEasting(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-emerald-400 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Northing (ft)</label>
                  <input
                    type="text"
                    value={geoNorthing}
                    onChange={(e) => setGeoNorthing(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-cyan-400 font-mono"
                  />
                </div>
              </div>
              <button
                onClick={handleConvertGeodetic}
                className="w-full py-1.5 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Transform Coordinates</span>
              </button>

              {geoResult && (
                <div className="p-2.5 bg-slate-900 border border-yellow-500/30 rounded-xl space-y-1 text-[11px] font-mono">
                  <div className="text-emerald-400">Lat: {geoResult.lat}°</div>
                  <div className="text-cyan-400">Lon: {geoResult.lon}°</div>
                  <div className="text-[10px] text-slate-400">EPSG:2136 ⇄ EPSG:4326</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 6: PROPERTIES INSPECTOR */}
        {activeTab === 'properties' && (
          <div className="space-y-4">
            {/* BEACON PROPERTIES */}
            {selectedElementType === 'beacon' && (
              (() => {
                const b = project.beacons.find((item) => item.id === selectedElementId);
                if (!b) return <p className="text-slate-400">Select an object on canvas.</p>;
                return (
                  <div className="bg-slate-950/60 border border-slate-800 p-3.5 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="font-extrabold text-amber-400 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                        <CircleDot className="w-3.5 h-3.5 text-amber-400" />
                        Beacon Properties
                      </span>
                      <button
                        onClick={() => onDeleteBeacon(b.id)}
                        className="p-1 rounded text-red-400 hover:bg-red-500/10 cursor-pointer"
                        title="Delete Beacon"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Beacon Name / ID</label>
                      <input
                        type="text"
                        value={b.name}
                        onChange={(e) => onUpdateBeacon({ ...b, name: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-100 font-mono font-bold focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Easting (ft)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={b.eastingFt}
                          onChange={(e) => onUpdateBeacon({ ...b, eastingFt: parseFloat(e.target.value) || 0 })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-emerald-400 font-mono focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Northing (ft)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={b.northingFt}
                          onChange={(e) => onUpdateBeacon({ ...b, northingFt: parseFloat(e.target.value) || 0 })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-cyan-400 font-mono focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Pillar Symbology</label>
                      <select
                        value={b.beaconType}
                        onChange={(e) => onUpdateBeacon({ ...b, beaconType: e.target.value as BeaconSymbology })}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200"
                      >
                        <option value="concrete_pillar">Concrete Pillar (CP)</option>
                        <option value="control_station">Control Station (SGS)</option>
                        <option value="iron_pin">Iron Pin / Pipe (IP)</option>
                        <option value="boundary_tree">Boundary Tree</option>
                        <option value="tbm">TBM Benchmark</option>
                      </select>
                    </div>
                  </div>
                );
              })()
            )}

            {/* TEXT ANNOTATION PROPERTIES */}
            {selectedElementType === 'annotation' && (
              (() => {
                const ann = (project.annotations || []).find((item) => item.id === selectedElementId);
                if (!ann) return <p className="text-slate-400">Select an object on canvas.</p>;
                return (
                  <div className="bg-slate-950/60 border border-slate-800 p-3.5 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="font-extrabold text-purple-400 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                        <span className="text-sm font-serif">A</span>
                        Text Entity Properties
                      </span>
                      {onDeleteAnnotation && (
                        <button
                          onClick={() => onDeleteAnnotation(ann.id)}
                          className="p-1 rounded text-red-400 hover:bg-red-500/10 cursor-pointer"
                          title="Delete Text Entity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Text Content</label>
                      <textarea
                        rows={3}
                        value={ann.text}
                        onChange={(e) => {
                          if (onUpdateAnnotation) onUpdateAnnotation({ ...ann, text: e.target.value });
                        }}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-purple-500 leading-snug"
                        placeholder="Enter text..."
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Easting (ft)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={ann.eastingFt}
                          onChange={(e) => {
                            if (onUpdateAnnotation) onUpdateAnnotation({ ...ann, eastingFt: parseFloat(e.target.value) || 0 });
                          }}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-emerald-400 font-mono focus:outline-none focus:border-purple-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Northing (ft)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={ann.northingFt}
                          onChange={(e) => {
                            if (onUpdateAnnotation) onUpdateAnnotation({ ...ann, northingFt: parseFloat(e.target.value) || 0 });
                          }}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-cyan-400 font-mono focus:outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Font Size (px)</label>
                        <input
                          type="number"
                          min="6"
                          max="100"
                          value={ann.fontSizePx || 12}
                          onChange={(e) => {
                            if (onUpdateAnnotation) onUpdateAnnotation({ ...ann, fontSizePx: parseInt(e.target.value, 10) || 12 });
                          }}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono focus:outline-none focus:border-purple-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Rotation (°)</label>
                        <input
                          type="number"
                          value={ann.rotationDeg || 0}
                          onChange={(e) => {
                            if (onUpdateAnnotation) onUpdateAnnotation({ ...ann, rotationDeg: parseFloat(e.target.value) || 0 });
                          }}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono focus:outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Color Palette</label>
                      <div className="flex items-center gap-1.5">
                        {['#ffffff', '#cbd5e1', '#f59e0b', '#38bdf8', '#4ade80', '#ec4899', '#c084fc'].map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => {
                              if (onUpdateAnnotation) onUpdateAnnotation({ ...ann, color: c });
                            }}
                            style={{ backgroundColor: c }}
                            className={`w-5 h-5 rounded-full border ${ann.color === c ? 'border-white ring-2 ring-purple-500' : 'border-slate-700'}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()
            )}

            {/* LINE PROPERTIES */}
            {selectedElementType === 'line' && (
              (() => {
                const l = project.lines.find((item) => item.id === selectedElementId);
                if (!l) return <p className="text-slate-400">Select an object on canvas.</p>;
                const dx = l.endEasting - l.startEasting;
                const dy = l.endNorthing - l.startNorthing;
                const dist = Math.hypot(dx, dy);
                let az = (Math.atan2(dx, dy) * 180) / Math.PI;
                if (az < 0) az += 360;
                const deg = Math.floor(az);
                const min = Math.floor((az - deg) * 60);

                return (
                  <div className="bg-slate-950/60 border border-slate-800 p-3.5 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="font-extrabold text-cyan-400 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                        <Ruler className="w-3.5 h-3.5 text-cyan-400" />
                        Line Entity Properties
                      </span>
                      <button
                        onClick={() => onDeleteLine(l.id)}
                        className="p-1 rounded text-red-400 hover:bg-red-500/10 cursor-pointer"
                        title="Delete Line"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-mono space-y-1">
                      <div className="flex justify-between text-slate-300">
                        <span>Length:</span>
                        <span className="text-amber-300 font-bold">{dist.toFixed(2)} ft ({(dist * 0.3048).toFixed(2)} m)</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>Azimuth:</span>
                        <span className="text-cyan-300 font-bold">{deg}° {String(min).padStart(2, '0')}'</span>
                      </div>
                      {l.layer && (
                        <div className="flex justify-between text-slate-400 text-[10px]">
                          <span>Layer:</span>
                          <span>{l.layer}</span>
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Line Category</label>
                      <select
                        value={l.lineType}
                        onChange={(e) => {
                          if (onUpdateLine) onUpdateLine({ ...l, lineType: e.target.value as any });
                        }}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200"
                      >
                        <option value="boundary">Parcel Boundary (shewn with dimensions)</option>
                        <option value="offset_setback">Road Setback / Right-of-Way</option>
                        <option value="traverse">Survey Traverse Leg</option>
                        <option value="tie_line">Tie Line to Control Station</option>
                        <option value="sheet_border">Sheet Neatline / Border</option>
                        <option value="drawing">General CAD Line (no badges)</option>
                      </select>
                    </div>
                  </div>
                );
              })()
            )}

            {/* PARCEL PROPERTIES */}
            {selectedElementType === 'parcel' && (
              (() => {
                const p = project.parcels.find((item) => item.id === selectedElementId);
                if (!p) return <p className="text-slate-400">Select an object on canvas.</p>;
                return (
                  <div className="bg-slate-950/60 border border-slate-800 p-3.5 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="font-extrabold text-pink-400 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-pink-400" />
                        Parcel Properties
                      </span>
                      <button
                        onClick={() => onDeleteParcel(p.id)}
                        className="p-1 rounded text-red-400 hover:bg-red-500/10 cursor-pointer"
                        title="Delete Parcel"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Parcel Name</label>
                      <input
                        type="text"
                        value={p.name}
                        onChange={(e) => {
                          if (onUpdateParcel) onUpdateParcel({ ...p, name: e.target.value });
                        }}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-100 font-bold focus:outline-none focus:border-pink-500"
                      />
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] space-y-1">
                      <div className="flex justify-between text-slate-300 font-mono">
                        <span>Acres:</span>
                        <span className="text-amber-300 font-bold">{p.areaAcres.toFixed(3)} Ac</span>
                      </div>
                      <div className="flex justify-between text-slate-300 font-mono">
                        <span>Hectares:</span>
                        <span className="text-emerald-300 font-bold">{p.areaHectares.toFixed(3)} Ha</span>
                      </div>
                      <div className="flex justify-between text-slate-300 font-mono">
                        <span>Sq. Feet:</span>
                        <span className="text-slate-200">{p.areaSqFt.toLocaleString(undefined, { maximumFractionDigits: 1 })} ft²</span>
                      </div>
                    </div>
                  </div>
                );
              })()
            )}

            {!selectedElementType && (
              <div className="p-6 text-center text-slate-500 space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto text-slate-400">
                  <Sliders className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold text-slate-400">Interactive Object Inspector</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Click any text entity, beacon, line, or parcel on the CAD canvas to inspect, modify text, and edit coordinates in real-time.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
