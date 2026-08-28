import React, { useState, useEffect } from 'react';
import {
  Compass,
  Ruler,
  Maximize2,
  Minimize2,
  X,
  MapPin,
  Sparkles,
  Layers,
  ArrowRight,
  RotateCcw,
  Check,
  Copy,
  Table,
  Sliders,
  FileSpreadsheet,
  Globe,
  TrendingUp,
  Activity,
  Award,
} from 'lucide-react';
import { MapDataset, MapPoint, MapLine } from '../types';
import { ghanaGridToWGS84, wgs84ToGhanaGrid } from '../utils/ghanaGrid';
import {
  calculateInverseWithBackBearing,
  calculateTraverseRadiation,
  parseDMSInput,
  formatDMS,
  getAreaMultiUnits,
  calculateBoundarySetbackPolygon,
} from '../utils/cogoTraverse';
import { calculateBearingAndDistance, calculateParcelArea } from '../utils/cadastralPlan';

export type InquiryToolMode =
  | 'distance_bearing'
  | 'area_perimeter'
  | 'coordinate_probe'
  | 'cogo_radiation'
  | 'setback_buffer'
  | 'converter';

interface GisInquirySuiteProps {
  isOpen: boolean;
  onClose: () => void;
  dataset: MapDataset;
  onAddPoint?: (point: MapPoint) => void;
  onAddLine?: (line: MapLine, points?: MapPoint[]) => void;
  onOpenCadastralPlan?: (box?: { eastingMin: number; eastingMax: number; northingMin: number; northingMax: number }) => void;
  cursorPos?: { lat: number; lon: number; eastingFt: number; northingFt: number } | null;
  initialMode?: InquiryToolMode;
}

export const GisInquirySuite: React.FC<GisInquirySuiteProps> = ({
  isOpen,
  onClose,
  dataset,
  onAddPoint,
  onAddLine,
  onOpenCadastralPlan,
  cursorPos,
  initialMode = 'distance_bearing',
}) => {
  const [activeMode, setActiveMode] = useState<InquiryToolMode>(initialMode);
  const [isMinimized, setIsMinimized] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  useEffect(() => {
    if (initialMode) {
      setActiveMode(initialMode);
    }
  }, [initialMode, isOpen]);

  // 1. Distance & Bearing (Inverse Inquiry) State
  const [ptAIndex, setPtAIndex] = useState<number>(0);
  const [ptBIndex, setPtBIndex] = useState<number>(dataset.points.length > 1 ? 1 : 0);
  const [customE1, setCustomE1] = useState('1311436.47');
  const [customN1, setCustomN1] = useState('390532.20');
  const [customE2, setCustomE2] = useState('1311612.30');
  const [customN2, setCustomN2] = useState('390580.45');
  const [useDatasetPoints, setUseDatasetPoints] = useState(dataset.points.length >= 2);

  // 2. Area & Perimeter State
  const [selectedPointIds, setSelectedPointIds] = useState<string[]>(
    dataset.points.map((p) => p.id)
  );

  // 3. COGO Radiation State
  const [radStartE, setRadStartE] = useState('1311436.47');
  const [radStartN, setRadStartN] = useState('390532.20');
  const [radBearingStr, setRadBearingStr] = useState('89-30-00');
  const [radDistanceFt, setRadDistanceFt] = useState('175.80');
  const [radStationName, setRadStationName] = useState('TRV-NEW');

  // 4. Setback / Buffer State
  const [setbackDistFt, setSetbackDistFt] = useState('50');
  const [setbackSide, setSetbackSide] = useState<'both' | 'left' | 'right'>('both');

  // 5. Coordinate Converter State
  const [convSys, setConvSys] = useState<'ghana_to_wgs' | 'wgs_to_ghana'>('ghana_to_wgs');
  const [convIn1, setConvIn1] = useState('1311500.00'); // E or Lat
  const [convIn2, setConvIn2] = useState('390500.00'); // N or Lon

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 1800);
  };

  if (!isOpen) return null;

  // Inverse Calculation result
  const p1E = useDatasetPoints && dataset.points[ptAIndex] ? dataset.points[ptAIndex].eastingFt : parseFloat(customE1) || 0;
  const p1N = useDatasetPoints && dataset.points[ptAIndex] ? dataset.points[ptAIndex].northingFt : parseFloat(customN1) || 0;
  const p2E = useDatasetPoints && dataset.points[ptBIndex] ? dataset.points[ptBIndex].eastingFt : parseFloat(customE2) || 0;
  const p2N = useDatasetPoints && dataset.points[ptBIndex] ? dataset.points[ptBIndex].northingFt : parseFloat(customN2) || 0;

  const inverseResult = calculateInverseWithBackBearing(p1E, p1N, p2E, p2N);

  // Area & Perimeter Calculation result
  const areaPoints = dataset.points.filter((p) => selectedPointIds.includes(p.id));
  const areaResult = areaPoints.length >= 3 ? calculateParcelArea(areaPoints) : null;
  const areaMulti = areaResult ? getAreaMultiUnits(areaResult.sqFt) : null;
  const areaPerimeterFt = areaPoints.length >= 2 ? areaPoints.reduce((acc, p, idx) => {
    const next = areaPoints[(idx + 1) % areaPoints.length];
    const dx = next.eastingFt - p.eastingFt;
    const dy = next.northingFt - p.northingFt;
    return acc + Math.sqrt(dx * dx + dy * dy);
  }, 0) : 0;

  // COGO Radiation Calculation result
  const radParsedDms = parseDMSInput(radBearingStr);
  const radDistance = parseFloat(radDistanceFt) || 0;
  const radStartEVal = parseFloat(radStartE) || 0;
  const radStartNVal = parseFloat(radStartN) || 0;
  const radiationResult = radParsedDms
    ? calculateTraverseRadiation(radStartEVal, radStartNVal, radParsedDms.deg, radParsedDms.min, radParsedDms.sec, radDistance)
    : null;

  // Coordinate Conversion calculation
  const convVal1 = parseFloat(convIn1) || 0;
  const convVal2 = parseFloat(convIn2) || 0;
  const convertedCoord =
    convSys === 'ghana_to_wgs'
      ? ghanaGridToWGS84(convVal1, convVal2)
      : wgs84ToGhanaGrid(convVal1, convVal2);

  return (
    <div
      className={`fixed bottom-4 right-4 z-40 w-[94vw] sm:w-[440px] bg-slate-900/98 backdrop-blur-xl border border-slate-700/80 rounded-2xl shadow-2xl transition-all flex flex-col ${
        isMinimized ? 'h-14' : 'max-h-[85vh]'
      }`}
    >
      {/* Header Bar */}
      <div className="p-3 bg-slate-950/80 border-b border-slate-800 rounded-t-2xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-500 to-cyan-500 p-0.5 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[6px] flex items-center justify-center">
              <Compass className="w-4 h-4 text-amber-400" />
            </div>
          </div>
          <div>
            <h3 className="font-bold text-xs text-slate-100 flex items-center gap-1.5">
              GIS Inquiry & Measurement Suite
              <span className="px-1.5 py-0.2 rounded text-[9px] bg-amber-500/20 text-amber-300 font-mono">
                EPSG:2136
              </span>
            </h3>
            <p className="text-[10px] text-slate-400">Ghana Grid Survey & Spatial Measurements</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200"
            title={isMinimized ? 'Expand' : 'Minimize'}
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-red-400"
            title="Close Inquiry Suite"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Tool Mode Tabs */}
          <div className="flex items-center gap-1 p-2 bg-slate-950/40 border-b border-slate-800 overflow-x-auto scrollbar-none text-[11px] font-semibold">
            <button
              onClick={() => setActiveMode('distance_bearing')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                activeMode === 'distance_bearing'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>Distance & Bearing</span>
            </button>
            <button
              onClick={() => setActiveMode('area_perimeter')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                activeMode === 'area_perimeter'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Area & Perimeter</span>
            </button>
            <button
              onClick={() => setActiveMode('cogo_radiation')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                activeMode === 'cogo_radiation'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>COGO Radiation</span>
            </button>
            <button
              onClick={() => setActiveMode('coordinate_probe')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                activeMode === 'coordinate_probe'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Probe Coordinates</span>
            </button>
            <button
              onClick={() => setActiveMode('converter')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                activeMode === 'converter'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Converter</span>
            </button>
          </div>

          {/* Content Area */}
          <div className="p-3.5 overflow-y-auto space-y-3.5 text-xs flex-1">
            {/* 1. DISTANCE & BEARING (INVERSE) */}
            {activeMode === 'distance_bearing' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">Point Pair Source:</span>
                  <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[10px]">
                    <button
                      onClick={() => setUseDatasetPoints(true)}
                      className={`px-2 py-0.5 rounded ${
                        useDatasetPoints ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400'
                      }`}
                    >
                      Dataset Points ({dataset.points.length})
                    </button>
                    <button
                      onClick={() => setUseDatasetPoints(false)}
                      className={`px-2 py-0.5 rounded ${
                        !useDatasetPoints ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400'
                      }`}
                    >
                      Manual Coordinates
                    </button>
                  </div>
                </div>

                {useDatasetPoints && dataset.points.length >= 2 ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">From Point (A):</label>
                      <select
                        value={ptAIndex}
                        onChange={(e) => setPtAIndex(parseInt(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                      >
                        {dataset.points.map((pt, idx) => (
                          <option key={pt.id || idx} value={idx}>
                            {pt.name || `Point ${idx + 1}`} ({pt.eastingFt.toFixed(0)} E, {pt.northingFt.toFixed(0)} N)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">To Point (B):</label>
                      <select
                        value={ptBIndex}
                        onChange={(e) => setPtBIndex(parseInt(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                      >
                        {dataset.points.map((pt, idx) => (
                          <option key={pt.id || idx} value={idx}>
                            {pt.name || `Point ${idx + 1}`} ({pt.eastingFt.toFixed(0)} E, {pt.northingFt.toFixed(0)} N)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Station 1 Easting (ft):</label>
                        <input
                          type="text"
                          value={customE1}
                          onChange={(e) => setCustomE1(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Station 1 Northing (ft):</label>
                        <input
                          type="text"
                          value={customN1}
                          onChange={(e) => setCustomN1(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Station 2 Easting (ft):</label>
                        <input
                          type="text"
                          value={customE2}
                          onChange={(e) => setCustomE2(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Station 2 Northing (ft):</label>
                        <input
                          type="text"
                          value={customN2}
                          onChange={(e) => setCustomN2(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Calculation Cards */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2 font-mono text-[11px]">
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="text-slate-400">Forward Bearing (A → B):</span>
                    <strong className="text-amber-400 text-xs">{inverseResult.forwardBearing}</strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="text-slate-400">Back Azimuth (B → A):</span>
                    <strong className="text-cyan-400">{inverseResult.backBearing}</strong>
                  </div>
                  <div className="h-px bg-slate-800 my-1" />
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="text-slate-400">Distance (Survey Feet):</span>
                    <strong className="text-emerald-400 text-xs">{inverseResult.distanceFt.toFixed(2)} ft</strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="text-slate-400">Distance (Meters):</span>
                    <strong className="text-slate-200">{inverseResult.distanceM.toFixed(3)} m</strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="text-slate-400">Distance (Gunter Chains):</span>
                    <strong className="text-purple-400">{(inverseResult.distanceFt / 66).toFixed(3)} ch</strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="text-slate-400">ΔEasting / ΔNorthing:</span>
                    <strong className="text-slate-300">
                      ΔE: {inverseResult.dE.toFixed(2)} ft | ΔN: {inverseResult.dN.toFixed(2)} ft
                    </strong>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() =>
                      copyToClipboard(
                        `Inverse: Bearing ${inverseResult.forwardBearing}, Dist: ${inverseResult.distanceFt.toFixed(2)} ft (${inverseResult.distanceM.toFixed(3)} m), Back: ${inverseResult.backBearing}`,
                        'inverse'
                      )
                    }
                    className="flex-1 py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {copiedText === 'inverse' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedText === 'inverse' ? 'Copied Result!' : 'Copy Bearing & Distance'}</span>
                  </button>
                  {onAddLine && (
                    <button
                      onClick={() => {
                        const lineId = `meas_line_${Date.now()}`;
                        onAddLine({
                          id: lineId,
                          name: `Meas (${inverseResult.forwardBearing})`,
                          points: [
                            [ghanaGridToWGS84(p1E, p1N).lat, ghanaGridToWGS84(p1E, p1N).lon],
                            [ghanaGridToWGS84(p2E, p2N).lat, ghanaGridToWGS84(p2E, p2N).lon],
                          ],
                          color: '#f59e0b',
                          width: 3,
                          type: 'measurement',
                          distanceFt: inverseResult.distanceFt,
                          bearingFormatted: inverseResult.forwardBearing,
                        });
                      }}
                      className="py-1.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Plot on Map</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 2. AREA & PERIMETER */}
            {activeMode === 'area_perimeter' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">Include Points for Polygon:</span>
                  <button
                    onClick={() => setSelectedPointIds(dataset.points.map((p) => p.id))}
                    className="text-[10px] text-amber-400 hover:underline"
                  >
                    Select All ({dataset.points.length})
                  </button>
                </div>

                {dataset.points.length >= 3 ? (
                  <div className="max-h-28 overflow-y-auto space-y-1 p-2 bg-slate-950 rounded-lg border border-slate-800">
                    {dataset.points.map((pt, idx) => {
                      const isChecked = selectedPointIds.includes(pt.id);
                      return (
                        <label
                          key={pt.id || idx}
                          className="flex items-center justify-between text-[11px] text-slate-300 hover:text-white cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedPointIds((prev) => [...prev, pt.id]);
                                } else {
                                  setSelectedPointIds((prev) => prev.filter((id) => id !== pt.id));
                                }
                              }}
                              className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0"
                            />
                            <span>{pt.name || `Point ${idx + 1}`}</span>
                          </div>
                          <span className="font-mono text-[10px] text-slate-400">
                            {pt.eastingFt.toFixed(0)} E, {pt.northingFt.toFixed(0)} N
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-[11px]">
                    At least 3 survey points are required to compute parcel area. Add or import points to calculate.
                  </div>
                )}

                {areaResult && areaMulti && (
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2 font-mono text-[11px]">
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-400">Acres (Ghana Standard):</span>
                      <strong className="text-amber-400 text-xs font-bold">{areaMulti.acres.toFixed(4)} Acres</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-400">Hectares (Metric):</span>
                      <strong className="text-cyan-400">{areaMulti.hectares.toFixed(4)} Ha</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-400">Perches (Survey units):</span>
                      <strong className="text-purple-400">{areaMulti.perches.toFixed(2)} Perches</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-400">Square Feet:</span>
                      <strong className="text-slate-200">{areaMulti.sqFt.toLocaleString(undefined, { maximumFractionDigits: 1 })} sq ft</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-400">Square Meters:</span>
                      <strong className="text-emerald-400">{areaMulti.sqMeters.toLocaleString(undefined, { maximumFractionDigits: 1 })} m²</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-400">Boundary Perimeter:</span>
                      <strong className="text-slate-300">{areaPerimeterFt.toFixed(2)} ft</strong>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() =>
                      copyToClipboard(
                        `Area: ${areaMulti?.acres.toFixed(4)} Acres (${areaMulti?.hectares.toFixed(4)} Ha, ${areaMulti?.sqFt.toFixed(1)} sq ft), Perimeter: ${areaPerimeterFt.toFixed(2)} ft`,
                        'area'
                      )
                    }
                    className="flex-1 py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {copiedText === 'area' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedText === 'area' ? 'Copied Area!' : 'Copy Multi-Unit Area'}</span>
                  </button>
                  {onOpenCadastralPlan && (
                    <button
                      onClick={() => onOpenCadastralPlan()}
                      className="py-1.5 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Site Plan</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 3. COGO RADIATION */}
            {activeMode === 'cogo_radiation' && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Start Easting (ft):</label>
                      <input
                        type="text"
                        value={radStartE}
                        onChange={(e) => setRadStartE(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Start Northing (ft):</label>
                      <input
                        type="text"
                        value={radStartN}
                        onChange={(e) => setRadStartN(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Bearing (DMS, e.g. 89-30-00):</label>
                      <input
                        type="text"
                        value={radBearingStr}
                        onChange={(e) => setRadBearingStr(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Distance (Survey Feet):</label>
                      <input
                        type="text"
                        value={radDistanceFt}
                        onChange={(e) => setRadDistanceFt(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">Target Station Name:</label>
                    <input
                      type="text"
                      value={radStationName}
                      onChange={(e) => setRadStationName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono"
                    />
                  </div>
                </div>

                {radiationResult && (
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2 font-mono text-[11px]">
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-400">Target Easting:</span>
                      <strong className="text-emerald-400 text-xs">{radiationResult.easting.toFixed(2)} ft</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-400">Target Northing:</span>
                      <strong className="text-cyan-400 text-xs">{radiationResult.northing.toFixed(2)} ft</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-400">Departure (ΔE):</span>
                      <strong className="text-slate-200">{radiationResult.dE.toFixed(2)} ft</strong>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-400">Latitude (ΔN):</span>
                      <strong className="text-slate-200">{radiationResult.dN.toFixed(2)} ft</strong>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() =>
                      radiationResult &&
                      copyToClipboard(
                        `Station: ${radStationName}, E: ${radiationResult.easting.toFixed(2)}, N: ${radiationResult.northing.toFixed(2)}`,
                        'rad'
                      )
                    }
                    className="flex-1 py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {copiedText === 'rad' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>Copy Target Point</span>
                  </button>
                  {onAddPoint && radiationResult && (
                    <button
                      onClick={() => {
                        const wgs = ghanaGridToWGS84(radiationResult.easting, radiationResult.northing);
                        onAddPoint({
                          id: `rad_${Date.now()}`,
                          name: radStationName,
                          lat: wgs.lat,
                          lon: wgs.lon,
                          eastingFt: radiationResult.easting,
                          northingFt: radiationResult.northing,
                          color: '#10b981',
                        });
                      }}
                      className="py-1.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Save as Point</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 4. COORDINATE PROBE (REALTIME CURSOR OR PICKED POINT) */}
            {activeMode === 'coordinate_probe' && (
              <div className="space-y-3">
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                  <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block">
                    Active Cursor Probe Position
                  </span>
                  {cursorPos ? (
                    <div className="space-y-1.5 font-mono text-[11px]">
                      <div className="flex items-center justify-between text-slate-300">
                        <span className="text-slate-400">Ghana Grid Easting:</span>
                        <strong className="text-emerald-400">{cursorPos.eastingFt.toLocaleString()} ft E</strong>
                      </div>
                      <div className="flex items-center justify-between text-slate-300">
                        <span className="text-slate-400">Ghana Grid Northing:</span>
                        <strong className="text-cyan-400">{cursorPos.northingFt.toLocaleString()} ft N</strong>
                      </div>
                      <div className="h-px bg-slate-800 my-1" />
                      <div className="flex items-center justify-between text-slate-300">
                        <span className="text-slate-400">WGS84 Latitude:</span>
                        <strong className="text-slate-200">{cursorPos.lat.toFixed(7)}°</strong>
                      </div>
                      <div className="flex items-center justify-between text-slate-300">
                        <span className="text-slate-400">WGS84 Longitude:</span>
                        <strong className="text-slate-200">{cursorPos.lon.toFixed(7)}°</strong>
                      </div>
                    </div>
                  ) : (
                    <p className="text-slate-400 text-xs italic">
                      Move cursor across the GIS map to live-probe real-world coordinates and Ghana Grid values.
                    </p>
                  )}
                </div>

                {cursorPos && (
                  <button
                    onClick={() =>
                      copyToClipboard(
                        `E: ${cursorPos.eastingFt.toFixed(2)} ft, N: ${cursorPos.northingFt.toFixed(2)} ft (Lat: ${cursorPos.lat.toFixed(6)}, Lon: ${cursorPos.lon.toFixed(6)})`,
                        'probe'
                      )
                    }
                    className="w-full py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {copiedText === 'probe' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>Copy Probed Coordinates</span>
                  </button>
                )}
              </div>
            )}

            {/* 5. CONVERTER */}
            {activeMode === 'converter' && (
              <div className="space-y-3">
                <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[10px]">
                  <button
                    onClick={() => {
                      setConvSys('ghana_to_wgs');
                      setConvIn1('1311500.00');
                      setConvIn2('390500.00');
                    }}
                    className={`flex-1 py-1 rounded text-center font-bold ${
                      convSys === 'ghana_to_wgs' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'
                    }`}
                  >
                    Ghana Grid (EPSG:2136) → WGS84
                  </button>
                  <button
                    onClick={() => {
                      setConvSys('wgs_to_ghana');
                      setConvIn1('5.782000');
                      setConvIn2('-0.082000');
                    }}
                    className={`flex-1 py-1 rounded text-center font-bold ${
                      convSys === 'wgs_to_ghana' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'
                    }`}
                  >
                    WGS84 Lat/Lon → Ghana Grid
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">
                      {convSys === 'ghana_to_wgs' ? 'Easting (ft):' : 'Latitude (°):'}
                    </label>
                    <input
                      type="text"
                      value={convIn1}
                      onChange={(e) => setConvIn1(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">
                      {convSys === 'ghana_to_wgs' ? 'Northing (ft):' : 'Longitude (°):'}
                    </label>
                    <input
                      type="text"
                      value={convIn2}
                      onChange={(e) => setConvIn2(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 font-mono"
                    />
                  </div>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5 font-mono text-[11px]">
                  {convSys === 'ghana_to_wgs' && 'lat' in convertedCoord && (
                    <>
                      <div className="flex items-center justify-between text-slate-300">
                        <span className="text-slate-400">Converted Latitude:</span>
                        <strong className="text-emerald-400">{convertedCoord.lat.toFixed(7)}°</strong>
                      </div>
                      <div className="flex items-center justify-between text-slate-300">
                        <span className="text-slate-400">Converted Longitude:</span>
                        <strong className="text-cyan-400">{convertedCoord.lon.toFixed(7)}°</strong>
                      </div>
                    </>
                  )}
                  {convSys === 'wgs_to_ghana' && 'eastingFt' in convertedCoord && (
                    <>
                      <div className="flex items-center justify-between text-slate-300">
                        <span className="text-slate-400">Converted Easting:</span>
                        <strong className="text-emerald-400">{convertedCoord.eastingFt.toLocaleString()} ft</strong>
                      </div>
                      <div className="flex items-center justify-between text-slate-300">
                        <span className="text-slate-400">Converted Northing:</span>
                        <strong className="text-cyan-400">{convertedCoord.northingFt.toLocaleString()} ft</strong>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
