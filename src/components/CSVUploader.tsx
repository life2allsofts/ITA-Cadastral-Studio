import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Upload,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Layers,
  Map as MapIcon,
  Compass,
  Sliders,
  Check,
  Scale,
  FileText,
  BookOpen,
} from 'lucide-react';
import { MapDataset } from '../types';
import { parseCSV, inspectRawCsvRows, RawParsedCsvRow } from '../utils/parsers';
import { SAMPLE_GHANA_GRID_CSV, SAMPLE_WGS84_CSV } from '../data/sampleDatasets';
import { CadastralPaperSize, CADASTRAL_SCALES } from '../utils/cadastralPlan';

interface CSVUploaderProps {
  onDatasetParsed: (dataset: MapDataset) => void;
  onOpenCadastralPlan?: (boxOrPaperSize?: any, scaleRatio?: number, tab?: any) => void;
  onOpenUserGuide?: () => void;
}

export const CSVUploader: React.FC<CSVUploaderProps> = ({
  onDatasetParsed,
  onOpenCadastralPlan,
  onOpenUserGuide,
}) => {
  const [csvContent, setCsvContent] = useState<string>(SAMPLE_GHANA_GRID_CSV);
  const [datasetTitle, setDatasetTitle] = useState<string>('Site Plan Survey Data');
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);

  // Target Paper Size & Scale option for Cadastral Plan
  const [selectedPaperSize, setSelectedPaperSize] = useState<CadastralPaperSize>('A4');
  const [selectedScaleRatio, setSelectedScaleRatio] = useState<number>(2500);

  // Connection & Point selection options
  const [connectionMode, setConnectionMode] = useState<'polygon' | 'line' | 'none'>('polygon');
  const [controlPointIdx, setControlPointIdx] = useState<number | null>(0);
  const [closurePointIdx, setClosurePointIdx] = useState<number | null>(5);
  const [selectedCorners, setSelectedCorners] = useState<number[]>([1, 2, 3, 4]);
  const [parsedRows, setParsedRows] = useState<RawParsedCsvRow[]>([]);

  // Impute custom coordinates (when control/closure not in CSV)
  const [showImputeCustom, setShowImputeCustom] = useState(false);
  const [imputeControlName, setImputeControlName] = useState('SGGA C2600 17 6');
  const [imputeControlN, setImputeControlN] = useState('364495.95');
  const [imputeControlE, setImputeControlE] = useState('1199762.43');
  const [imputeClosureName, setImputeClosureName] = useState('SGGA C2600 17 4');
  const [imputeClosureN, setImputeClosureN] = useState('363758.63');
  const [imputeClosureE, setImputeClosureE] = useState('1199747.88');

  // Update parsed preview rows whenever csv content changes
  useEffect(() => {
    try {
      const rows = inspectRawCsvRows(csvContent);
      setParsedRows(rows);

      if (rows.length > 0) {
        // Automatically default first point as control point if available
        setControlPointIdx(0);
        // Default last point as closure point if more than 3 rows
        if (rows.length >= 4) {
          const lastIdx = rows.length - 1;
          setClosurePointIdx(lastIdx);
          // Middle points as plot corners
          const corners = rows.map((r) => r.index).filter((idx) => idx !== 0 && idx !== lastIdx);
          setSelectedCorners(corners);
        } else {
          setClosurePointIdx(null);
          setSelectedCorners(rows.map((r) => r.index).filter((idx) => idx !== 0));
        }
      }
    } catch {
      setParsedRows([]);
    }
  }, [csvContent]);

  const handleToggleCorner = (index: number) => {
    if (selectedCorners.includes(index)) {
      setSelectedCorners(selectedCorners.filter((i) => i !== index));
    } else {
      setSelectedCorners([...selectedCorners, index].sort((a, b) => a - b));
    }
  };

  const handleParse = () => {
    try {
      setError(null);
      const dataset = parseCSV(csvContent, datasetTitle, {
        connectionMode,
        controlPointIndex: controlPointIdx,
        closurePointIndex: closurePointIdx,
        selectedCornerIndices: selectedCorners,
      });

      if (dataset.points.length === 0) {
        setError('No valid points could be extracted from the CSV.');
        return;
      }

      setSuccessInfo(`Loaded ${dataset.points.length} points (${selectedCorners.length} plot corners, ${controlPointIdx !== null ? '1 control station' : '0 control'})`);
      onDatasetParsed(dataset);
    } catch (err: any) {
      setError(err.message || 'Error parsing CSV file.');
    }
  };

  const handleParseAndOpenPlan = (targetTab: 'preview' | 'diagram' = 'preview', targetViewMode: 'site-plan' | 'diagram' | 'side-by-side' = 'side-by-side') => {
    try {
      setError(null);
      const dataset = parseCSV(csvContent, datasetTitle, {
        connectionMode,
        controlPointIndex: controlPointIdx,
        closurePointIndex: closurePointIdx,
        selectedCornerIndices: selectedCorners,
      });

      if (dataset.points.length === 0) {
        setError('No valid points could be extracted from the CSV.');
        return;
      }

      // Extract corner beacons
      const cornerRows = parsedRows.filter((r) => selectedCorners.includes(r.index));
      const cornerBeacons = cornerRows.map((r, idx) => ({
        id: `beacon_csv_${r.index + 1}`,
        name: r.beaconName,
        lat: r.lat,
        lon: r.lon,
        eastingFt: r.easting,
        northingFt: r.northing,
      }));

      // Extract or Impute Control Point
      let controlPoint: any = null;
      if (showImputeCustom && imputeControlName.trim()) {
        controlPoint = {
          name: imputeControlName.trim(),
          northingFt: parseFloat(imputeControlN) || 364495.95,
          eastingFt: parseFloat(imputeControlE) || 1199762.43,
          role: 'control',
        };
      } else if (controlPointIdx !== null && parsedRows[controlPointIdx]) {
        const r = parsedRows[controlPointIdx];
        controlPoint = {
          name: r.beaconName,
          northingFt: r.northing,
          eastingFt: r.easting,
          lat: r.lat,
          lon: r.lon,
          role: 'control',
        };
      }

      // Extract or Impute Closure Point
      let closurePoint: any = null;
      if (showImputeCustom && imputeClosureName.trim()) {
        closurePoint = {
          name: imputeClosureName.trim(),
          northingFt: parseFloat(imputeClosureN) || 363758.63,
          eastingFt: parseFloat(imputeClosureE) || 1199747.88,
          role: 'closure',
        };
      } else if (closurePointIdx !== null && parsedRows[closurePointIdx]) {
        const r = parsedRows[closurePointIdx];
        closurePoint = {
          name: r.beaconName,
          northingFt: r.northing,
          eastingFt: r.easting,
          lat: r.lat,
          lon: r.lon,
          role: 'closure',
        };
      }

      setSuccessInfo(
        `Loaded ${dataset.points.length} points into ${selectedPaperSize} Cadastral Plan${
          controlPoint ? ` with Control Station (${controlPoint.name})` : ''
        }.`
      );
      onDatasetParsed(dataset);

      if (onOpenCadastralPlan) {
        setTimeout(() => {
          onOpenCadastralPlan({
            paperSize: selectedPaperSize,
            scaleRatio: selectedScaleRatio,
            beacons: cornerBeacons.length >= 3 ? cornerBeacons : undefined,
            controlPoint,
            closurePoint,
            diagramViewMode: targetViewMode,
            tab: targetTab,
            showDiagramOfSurvey: !!controlPoint,
          });
        }, 100);
      }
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
      setDatasetTitle(file.name.replace(/\.[^/.]+$/, ''));
      setError(null);
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800 text-slate-100 p-4 space-y-4 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800 flex-shrink-0">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
          <div>
            <h3 className="font-extrabold text-sm text-white">CSV to Cadastral Site Plan</h3>
            <p className="text-[11px] text-slate-400">Import Northing, Easting, Beacon & Control Points</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {onOpenUserGuide && (
            <button
              type="button"
              onClick={onOpenUserGuide}
              className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              title="Open Cadastral Plan CSV Workflow Guide"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>Guide</span>
            </button>
          )}
          <button
            onClick={() => {
              setCsvContent(SAMPLE_GHANA_GRID_CSV);
              setDatasetTitle('Site Plan (SGGA G4250/24)');
              setError(null);
            }}
            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 text-[11px] font-semibold border border-slate-700 transition-colors cursor-pointer"
            title="Load standard Northing, Easting, Beacon survey format"
          >
            Sample Site Plan CSV
          </button>
          <button
            onClick={() => {
              setCsvContent(SAMPLE_WGS84_CSV);
              setDatasetTitle('WGS84 Clusters CSV');
              setError(null);
            }}
            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 text-[11px] font-semibold border border-slate-700 transition-colors cursor-pointer"
            title="Load WGS84 Lat/Lng CSV"
          >
            Sample WGS84
          </button>
        </div>
      </div>

      {/* Dataset Title Field */}
      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-300">Dataset / Plan Name</label>
        <input
          type="text"
          value={datasetTitle}
          onChange={(e) => setDatasetTitle(e.target.value)}
          className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none focus:ring-2 focus:ring-emerald-500/50"
        />
      </div>

      {/* File Dropzone */}
      <div className="relative border-2 border-dashed border-slate-800 hover:border-emerald-500/50 rounded-2xl p-3.5 text-center transition-colors bg-slate-950/50">
        <input
          type="file"
          accept=".csv,.txt,.tsv"
          onChange={handleFileUpload}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <Upload className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
        <p className="text-xs font-semibold text-slate-200">Click or Drag & Drop CSV / TXT File</p>
        <p className="text-[10px] text-slate-500 mt-0.5 font-mono">Format: Northing, Easting, Beacon (Tab or Comma)</p>
      </div>

      {/* CSV Raw Textarea */}
      <div className="flex flex-col rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-inner">
        <div className="bg-slate-900/80 px-3 py-1.5 border-b border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
          <span>Raw Survey Coordinates (Northing, Easting, Beacon)</span>
          <span className="text-[10px] text-emerald-400">{parsedRows.length} Points Detected</span>
        </div>
        <textarea
          value={csvContent}
          onChange={(e) => setCsvContent(e.target.value)}
          className="w-full h-32 p-3 bg-transparent text-xs font-mono text-slate-200 outline-none resize-none leading-relaxed"
          spellCheck={false}
        />
      </div>

      {/* SURVEY POINT CLASSIFICATION & CONNECTION CONFIGURATION */}
      {parsedRows.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" /> Point Role & Boundary Setup
            </span>
            <span className="text-[10px] text-slate-400">
              Select Corners & Control Points
            </span>
          </div>

          {/* Connection Mode Selector */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">Boundary Connection:</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setConnectionMode('polygon')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 border ${
                  connectionMode === 'polygon'
                    ? 'bg-pink-500/20 text-pink-300 border-pink-500/40 shadow-sm'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                Closed Polygon
              </button>
              <button
                type="button"
                onClick={() => setConnectionMode('line')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 border ${
                  connectionMode === 'line'
                    ? 'bg-blue-500/20 text-blue-300 border-blue-500/40 shadow-sm'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                Transect Line
              </button>
              <button
                type="button"
                onClick={() => setConnectionMode('none')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 border ${
                  connectionMode === 'none'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                Points Only
              </button>
            </div>
          </div>

          {/* Control Point & Closure Point Dropdowns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-red-400 mb-1">
                Control Point (Base Station):
              </label>
              <select
                value={controlPointIdx !== null ? controlPointIdx : ''}
                onChange={(e) => {
                  const nextCtrl = e.target.value === '' ? null : Number(e.target.value);
                  const prevCtrl = controlPointIdx;
                  setControlPointIdx(nextCtrl);
                  if (nextCtrl !== null && nextCtrl === closurePointIdx) {
                    setClosurePointIdx(null);
                  }
                  setSelectedCorners((prev) => {
                    const updated = prev.filter((idx) => idx !== nextCtrl);
                    if (prevCtrl !== null && prevCtrl !== nextCtrl && prevCtrl !== closurePointIdx && !updated.includes(prevCtrl)) {
                      updated.push(prevCtrl);
                    }
                    return updated.sort((a, b) => a - b);
                  });
                }}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-amber-500"
              >
                <option value="">None (No Tie Line)</option>
                {parsedRows.map((r) => (
                  <option key={r.index} value={r.index}>
                    Point #{r.index + 1}: {r.beaconName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-purple-400 mb-1">
                Closure Control Point:
              </label>
              <select
                value={closurePointIdx !== null ? closurePointIdx : ''}
                onChange={(e) => {
                  const nextClosure = e.target.value === '' ? null : Number(e.target.value);
                  const prevClosure = closurePointIdx;
                  setClosurePointIdx(nextClosure);
                  if (nextClosure !== null && nextClosure === controlPointIdx) {
                    setControlPointIdx(null);
                  }
                  setSelectedCorners((prev) => {
                    const updated = prev.filter((idx) => idx !== nextClosure);
                    if (prevClosure !== null && prevClosure !== nextClosure && prevClosure !== controlPointIdx && !updated.includes(prevClosure)) {
                      updated.push(prevClosure);
                    }
                    return updated.sort((a, b) => a - b);
                  });
                }}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-amber-500"
              >
                <option value="">None (Not in CSV)</option>
                {parsedRows.map((r) => (
                  <option key={r.index} value={r.index}>
                    Point #{r.index + 1}: {r.beaconName} (Omit from table)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Toggle between CSV stations and Impute Custom Coordinates */}
          <div className="pt-1 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowImputeCustom(!showImputeCustom)}
              className="text-[11px] font-bold text-amber-400 hover:text-amber-300 underline cursor-pointer flex items-center gap-1"
            >
              <Compass className="w-3 h-3" />
              <span>{showImputeCustom ? '← Use CSV Station Columns' : '+ Impute Custom Station Coordinates (if not in CSV)'}</span>
            </button>
            {showImputeCustom && (
              <span className="text-[10px] text-emerald-400 font-semibold">Custom Impute Active</span>
            )}
          </div>

          {/* Impute Custom Station Form */}
          {showImputeCustom && (
            <div className="p-3 bg-slate-900/90 rounded-xl border border-amber-500/30 space-y-3 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Control Point Impute */}
                <div className="space-y-1.5 bg-slate-950 p-2.5 rounded-lg border border-red-500/30">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-red-400">
                    Control Point (Radiation Base)
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400">Station Name</label>
                    <input
                      type="text"
                      value={imputeControlName}
                      onChange={(e) => setImputeControlName(e.target.value)}
                      placeholder="e.g. SGGA C2600 17 6"
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[9px] text-slate-400">Northing X (ft)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={imputeControlN}
                        onChange={(e) => setImputeControlN(e.target.value)}
                        placeholder="364495.95"
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] text-slate-400">Easting Y (ft)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={imputeControlE}
                        onChange={(e) => setImputeControlE(e.target.value)}
                        placeholder="1199762.43"
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Closure Point Impute */}
                <div className="space-y-1.5 bg-slate-950 p-2.5 rounded-lg border border-purple-500/30">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-purple-400">
                    Closure Check Station (Double Arrows)
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400">Pillar Name</label>
                    <input
                      type="text"
                      value={imputeClosureName}
                      onChange={(e) => setImputeClosureName(e.target.value)}
                      placeholder="e.g. SGGA C2600 17 4"
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[9px] text-slate-400">Northing X (ft)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={imputeClosureN}
                        onChange={(e) => setImputeClosureN(e.target.value)}
                        placeholder="363758.63"
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] text-slate-400">Easting Y (ft)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={imputeClosureE}
                        onChange={(e) => setImputeClosureE(e.target.value)}
                        placeholder="1199747.88"
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Point Selection Checklist */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-semibold text-slate-300">
                Plot Corners ({selectedCorners.length} of {parsedRows.length} active):
              </label>
              <button
                type="button"
                onClick={() => {
                  if (selectedCorners.length === parsedRows.length) {
                    setSelectedCorners([]);
                  } else {
                    setSelectedCorners(parsedRows.map((r) => r.index).filter((idx) => idx !== controlPointIdx && idx !== closurePointIdx));
                  }
                }}
                className="text-[10px] text-amber-400 hover:underline cursor-pointer"
              >
                Reset Default Corners
              </button>
            </div>

            <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
              {parsedRows.map((r) => {
                const isCtrl = r.index === controlPointIdx;
                const isClosure = r.index === closurePointIdx;
                const isCorner = selectedCorners.includes(r.index);

                return (
                  <div
                    key={r.index}
                    onClick={() => {
                      if (!isCtrl && !isClosure) {
                        handleToggleCorner(r.index);
                      }
                    }}
                    className={`flex items-center justify-between p-2 rounded-xl text-xs font-mono border transition-colors cursor-pointer ${
                      isCtrl
                        ? 'bg-red-950/40 border-red-800/60 text-red-300'
                        : isClosure
                        ? 'bg-purple-950/40 border-purple-800/60 text-purple-300'
                        : isCorner
                        ? 'bg-pink-950/30 border-pink-800/60 text-pink-200'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isCorner}
                        disabled={isCtrl || isClosure}
                        onChange={() => handleToggleCorner(r.index)}
                        className="rounded accent-pink-500"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <span className="font-bold">#{r.index + 1} {r.beaconName}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isCtrl && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-sans font-bold bg-red-500/20 text-red-300 border border-red-500/40">
                          CONTROL
                        </span>
                      )}
                      {isClosure && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-sans font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40">
                          CLOSURE
                        </span>
                      )}
                      {!isCtrl && !isClosure && isCorner && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-sans font-bold bg-pink-500/20 text-pink-300 border border-pink-500/40">
                          CORNER
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400">
                        N: {r.northing.toFixed(1)} | E: {r.easting.toFixed(1)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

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

      {/* Target Plan Paper Size & Scale Option (Allows choosing paper size after importing CSV before showing plan) */}
      <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Target Cadastral Paper Size
          </span>
          <span className="text-[10px] font-mono font-bold text-slate-300 bg-slate-800 px-2 py-0.5 rounded-md border border-slate-700">
            {selectedPaperSize} Sheet
          </span>
        </div>

        {/* Paper Size Quick Buttons */}
        <div className="grid grid-cols-5 gap-1.5">
          {[
            { size: 'A4' as const, label: 'A4', desc: '1×1' },
            { size: 'A3' as const, label: 'A3', desc: '2×2' },
            { size: 'A2' as const, label: 'A2', desc: '3×3' },
            { size: 'A1' as const, label: 'A1', desc: '5×5' },
            { size: 'A0' as const, label: 'A0', desc: '7×7' },
          ].map((p) => {
            const isSelected = selectedPaperSize === p.size;
            return (
              <button
                key={p.size}
                type="button"
                onClick={() => setSelectedPaperSize(p.size)}
                className={`py-1.5 px-1 rounded-xl text-center border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold shadow-md shadow-amber-500/20'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800'
                }`}
              >
                <div className="text-xs font-mono font-bold">{p.label}</div>
                <div className={`text-[9px] ${isSelected ? 'text-slate-950 font-semibold' : 'text-slate-500'}`}>
                  {p.desc}
                </div>
              </button>
            );
          })}
        </div>

        {/* Scale Selector */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
          <label className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
            <Scale className="w-3 h-3 text-amber-400" /> Plan Scale:
          </label>
          <select
            value={selectedScaleRatio}
            onChange={(e) => setSelectedScaleRatio(Number(e.target.value))}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-amber-300 font-mono focus:outline-none focus:border-amber-500"
          >
            {CADASTRAL_SCALES.map((s) => (
              <option key={s.ratio} value={s.ratio}>
                {s.label} ({s.interval} ft grid)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2 pt-1">
        <div className="grid grid-cols-2 gap-2">
          {/* Show on GIS Map */}
          <button
            onClick={handleParse}
            className="py-2.5 px-2 sm:px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-emerald-300 text-[11px] sm:text-xs font-bold border border-emerald-500/40 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Show on GIS Map</span>
          </button>

          {/* Main: Generate Site Plan */}
          <button
            onClick={() => handleParseAndOpenPlan('preview', 'side-by-side')}
            className="py-2.5 px-2 sm:px-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-[11px] sm:text-xs shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer group"
          >
            <Sparkles className="w-3.5 h-3.5 text-slate-950 shrink-0" />
            <span>Generate Site Plan</span>
          </button>
        </div>

        {/* Generate Diagram of Survey (Not to Scale) */}
        <button
          onClick={() => handleParseAndOpenPlan('diagram', 'diagram')}
          className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-extrabold text-xs border border-amber-500/40 shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer group hover:border-amber-400"
        >
          <Compass className="w-4 h-4 text-amber-400 group-hover:rotate-45 transition-transform" />
          <span>Generate Diagram of Survey (Not to Scale)</span>
        </button>
      </div>
    </div>
  );
};
