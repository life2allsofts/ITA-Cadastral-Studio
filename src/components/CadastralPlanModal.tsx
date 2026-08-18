import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Printer,
  Download,
  FileText,
  Sliders,
  Settings,
  Sparkles,
  MapPin,
  Compass,
  Layers,
  Check,
  RefreshCw,
  Edit3,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Info,
  Calendar,
  User,
  ShieldCheck,
  Building,
} from 'lucide-react';
import { toPng, toSvg } from 'html-to-image';
import { MapPoint, MapLine } from '../types';
import {
  CadastralPlanConfig,
  BeaconEntry,
  calculateParcelArea,
  computeAutoGridIntersection,
  generateBoundarySchedule,
  TieLineEntry,
} from '../utils/cadastralPlan';
import { wgs84ToGhanaGrid, ghanaGridToWGS84 } from '../utils/ghanaGrid';

interface CadastralPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  datasetPoints: MapPoint[];
  datasetLines: MapLine[];
  drawnBox?: {
    eastingMin: number;
    eastingMax: number;
    northingMin: number;
    northingMax: number;
  } | null;
}

export const CadastralPlanModal: React.FC<CadastralPlanModalProps> = ({
  isOpen,
  onClose,
  datasetPoints,
  datasetLines,
  drawnBox,
}) => {
  const printRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<'preview' | 'details' | 'grid'>('preview');
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Initialize Cadastral Plan Configuration with standard Survey & Mapping Division (Lands Commission) defaults
  const [config, setConfig] = useState<CadastralPlanConfig>(() => {
    // Collect beacons from dataset points or line polygons
    let initialBeacons: BeaconEntry[] = [];

    if (datasetPoints && datasetPoints.length >= 3) {
      initialBeacons = datasetPoints.map((p, idx) => {
        const ghana = p.eastingFt && p.northingFt ? { eastingFt: p.eastingFt, northingFt: p.northingFt } : wgs84ToGhanaGrid(p.lat, p.lon);
        return {
          id: p.id,
          name: p.name.includes('/') ? p.name : `SGGA.C3335/26/${idx + 1}`,
          lat: p.lat,
          lon: p.lon,
          eastingFt: ghana.eastingFt,
          northingFt: ghana.northingFt,
        };
      });
    } else if (datasetLines && datasetLines.length > 0) {
      const poly = datasetLines.find((l) => l.isPolygon) || datasetLines[0];
      if (poly && poly.coordinates.length >= 3) {
        // Exclude duplicate closing point if present
        const coords = [...poly.coordinates];
        if (
          coords.length > 3 &&
          coords[0][0] === coords[coords.length - 1][0] &&
          coords[0][1] === coords[coords.length - 1][1]
        ) {
          coords.pop();
        }
        initialBeacons = coords.map((c, idx) => {
          const ghana = wgs84ToGhanaGrid(c[0], c[1]);
          return {
            id: `beacon_${idx + 1}`,
            name: `SGGA.C3335/26/${idx + 1}`,
            lat: c[0],
            lon: c[1],
            eastingFt: ghana.eastingFt,
            northingFt: ghana.northingFt,
          };
        });
      }
    }

    // Default sample beacons if dataset is empty
    if (initialBeacons.length === 0) {
      const sample1 = ghanaGridToWGS84(1311436.47, 390532.2);
      const sample2 = ghanaGridToWGS84(1311622.44, 390529.81);
      const sample3 = ghanaGridToWGS84(1311579.07, 390291.1);
      const sample4 = ghanaGridToWGS84(1311474.76, 390305.96);

      initialBeacons = [
        { id: 'b1', name: 'SGGA.C3335/26/1', lat: sample1.lat, lon: sample1.lon, eastingFt: 1311436.47, northingFt: 390532.2 },
        { id: 'b2', name: 'SGGA.C3335/26/2', lat: sample2.lat, lon: sample2.lon, eastingFt: 1311622.44, northingFt: 390529.81 },
        { id: 'b3', name: 'SGGA.C3335/26/3', lat: sample3.lat, lon: sample3.lon, eastingFt: 1311579.07, northingFt: 390291.1 },
        { id: 'b4', name: 'SGGA.C3335/26/4', lat: sample4.lat, lon: sample4.lon, eastingFt: 1311474.76, northingFt: 390305.96 },
      ];
    }

    const gridBox = drawnBox || computeAutoGridIntersection(initialBeacons, 1000);

    return {
      title: 'PLAN OF LAND',
      clientNames: 'WILLIAM APPIAGYEI AND HANNAH ASIEDUAA BOATENG',
      legendDescription: 'Shewn Edged Pink',
      scaleText: 'Scale 1 : 2500',
      scaleRatio: 2500,
      paperSize: 'A4',
      orientation: 'portrait',
      locality: 'NEW NINGO',
      district: 'Ni.P.D.A.',
      region: 'GREATER ACCRA',
      surveyorName: 'DANIEL ODOTEI BROWN',
      surveyorType: 'Licensed Surveyor',
      surveyorLicenseNo: 'No. 334',
      surveyorAddress: 'P.O. BOX CT 9416, CANTONMENTS',
      surveyDate: '24-04-2026',
      regionalSurveyorOffice: 'GREATER ACCRA',
      directorOfSurveysDate: '25-MAY-2026',
      directorOfSurveysName: 'KWAME ASAMOAH OWUSU',
      referenceMeridian: 'Meridian 1° West.\nNational Grid.',
      colorEdge: '#ec4899', // Pink
      eastingMin: gridBox.eastingMin,
      eastingMax: gridBox.eastingMax,
      northingMin: gridBox.northingMin,
      northingMax: gridBox.northingMax,
      gridInterval: 1000,
      beacons: initialBeacons,
      tieLines: [
        {
          beaconFrom: 'SGGA.EX.TD.19/2',
          northingX: 358320.5,
          eastingY: 1260681.89,
          bearingDeg: 57,
          bearingMin: 36,
          distanceFt: 60113.4,
          beaconTo: 'SGGA.C3335/26/1',
        },
      ],
    };
  });

  // Re-sync beacons when opened with new points/box
  useEffect(() => {
    if (drawnBox) {
      setConfig((prev) => ({
        ...prev,
        eastingMin: drawnBox.eastingMin,
        eastingMax: drawnBox.eastingMax,
        northingMin: drawnBox.northingMin,
        northingMax: drawnBox.northingMax,
      }));
    } else if (datasetPoints && datasetPoints.length >= 3) {
      const beacons: BeaconEntry[] = datasetPoints.map((p, idx) => {
        const ghana = p.eastingFt && p.northingFt ? { eastingFt: p.eastingFt, northingFt: p.northingFt } : wgs84ToGhanaGrid(p.lat, p.lon);
        return {
          id: p.id,
          name: p.name.includes('/') ? p.name : `SGGA.C3335/26/${idx + 1}`,
          lat: p.lat,
          lon: p.lon,
          eastingFt: ghana.eastingFt,
          northingFt: ghana.northingFt,
        };
      });

      const autoGrid = computeAutoGridIntersection(beacons, config.gridInterval);
      setConfig((prev) => ({
        ...prev,
        beacons,
        eastingMin: autoGrid.eastingMin,
        eastingMax: autoGrid.eastingMax,
        northingMin: autoGrid.northingMin,
        northingMax: autoGrid.northingMax,
      }));
    }
  }, [isOpen, drawnBox]);

  if (!isOpen) return null;

  const area = calculateParcelArea(config.beacons);
  const boundarySchedule = generateBoundarySchedule(config.beacons);

  // Auto-center 4 Grid Lines calculations
  const handleAutoCenterGrid = (interval: number) => {
    const autoGrid = computeAutoGridIntersection(config.beacons, interval);
    setConfig((prev) => ({
      ...prev,
      eastingMin: autoGrid.eastingMin,
      eastingMax: autoGrid.eastingMax,
      northingMin: autoGrid.northingMin,
      northingMax: autoGrid.northingMax,
      gridInterval: interval,
    }));
  };

  // SVG Coordinate Conversion for Canvas Rendering inside the 4-grid intersection box
  // Canvas dimensions in printable units (e.g. 500px width x 600px height for the map box)
  const mapBoxWidth = 520;
  const mapBoxHeight = 560;

  // Margin padding inside the grid box so the 4 intersection lines form a neat square
  const gridMarginX = 60;
  const gridMarginY = 60;
  const gridInnerWidth = mapBoxWidth - gridMarginX * 2; // 400
  const gridInnerHeight = mapBoxHeight - gridMarginY * 2; // 440

  const toSvgX = (eastingFt: number) => {
    const eMin = config.eastingMin;
    const eMax = config.eastingMax;
    const ratio = (eastingFt - eMin) / (eMax - eMin);
    return gridMarginX + ratio * gridInnerWidth;
  };

  const toSvgY = (northingFt: number) => {
    const nMin = config.northingMin;
    const nMax = config.northingMax;
    // Y-axis inverted in SVG (North goes up)
    const ratio = (northingFt - nMin) / (nMax - nMin);
    return mapBoxHeight - gridMarginY - ratio * gridInnerHeight;
  };

  // Polygon Path for parcel boundary
  const polygonPointsSvg = config.beacons
    .map((b) => `${toSvgX(b.eastingFt)},${toSvgY(b.northingFt)}`)
    .join(' ');

  // Export handlers
  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPng = async () => {
    if (!printRef.current) return;
    try {
      setIsExporting(true);
      setExportNotice('Rendering high-resolution Cadastral Sheet PNG...');
      const dataUrl = await toPng(printRef.current, { quality: 0.98, pixelRatio: 3 });
      const link = document.createElement('a');
      link.download = `Cadastral_Site_Plan_${config.locality.replace(/\s+/g, '_')}_${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      setExportNotice('Cadastral Plan downloaded successfully!');
      setTimeout(() => setExportNotice(null), 3000);
    } catch (err) {
      console.error('PNG export failed', err);
      setExportNotice('Export failed. Please try print dialog.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-6xl max-h-[96vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Top Header */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-base sm:text-lg font-bold text-slate-100">
                  Cadastral Site Plan Generator
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-pink-500/20 text-pink-300 border border-pink-500/30">
                  Standard 4-Grid A4 Format
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Official Lands Commission (Survey & Mapping Division) format with 4-Line Grid Intersections & Beacon Table
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Tab Switcher */}
            <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800">
              <button
                onClick={() => setActiveTab('preview')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'preview' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Plan Sheet Preview
              </button>
              <button
                onClick={() => setActiveTab('details')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'details' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Cadastral Details & Titles
              </button>
              <button
                onClick={() => setActiveTab('grid')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'grid' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                4-Grid Setup
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/50">
          {activeTab === 'details' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto animate-in fade-in duration-150">
              {/* Land & Client Details */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2">
                  <User className="w-4 h-4" /> Title & Client Specification
                </h3>

                <div>
                  <label className="block text-slate-400 text-xs font-medium mb-1">Plan Title</label>
                  <input
                    type="text"
                    value={config.title}
                    onChange={(e) => setConfig({ ...config, title: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 font-serif font-bold focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-xs font-medium mb-1">Applicant / Client Names (e.g. for ...)</label>
                  <textarea
                    rows={2}
                    value={config.clientNames}
                    onChange={(e) => setConfig({ ...config, clientNames: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 font-serif font-bold focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Locality</label>
                    <input
                      type="text"
                      value={config.locality}
                      onChange={(e) => setConfig({ ...config, locality: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-semibold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">District / Assembly</label>
                    <input
                      type="text"
                      value={config.district}
                      onChange={(e) => setConfig({ ...config, district: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-semibold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Region</label>
                    <input
                      type="text"
                      value={config.region}
                      onChange={(e) => setConfig({ ...config, region: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-semibold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Legend / Edging</label>
                    <input
                      type="text"
                      value={config.legendDescription}
                      onChange={(e) => setConfig({ ...config, legendDescription: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-serif italic focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Scale Display</label>
                    <input
                      type="text"
                      value={config.scaleText}
                      onChange={(e) => setConfig({ ...config, scaleText: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-serif focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Licensed Surveyor & Regional Approvals */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2">
                  <ShieldCheck className="w-4 h-4" /> Surveyor Stamp & Approvals
                </h3>

                <div>
                  <label className="block text-slate-400 text-xs font-medium mb-1">Licensed Surveyor Name</label>
                  <input
                    type="text"
                    value={config.surveyorName}
                    onChange={(e) => setConfig({ ...config, surveyorName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 font-serif font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">License / Reg No.</label>
                    <input
                      type="text"
                      value={config.surveyorLicenseNo}
                      onChange={(e) => setConfig({ ...config, surveyorLicenseNo: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Survey Date</label>
                    <input
                      type="text"
                      value={config.surveyDate}
                      onChange={(e) => setConfig({ ...config, surveyDate: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 text-xs font-medium mb-1">Surveyor Postal Address</label>
                  <input
                    type="text"
                    value={config.surveyorAddress}
                    onChange={(e) => setConfig({ ...config, surveyorAddress: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Regional Approver</label>
                    <input
                      type="text"
                      value={config.directorOfSurveysName}
                      onChange={(e) => setConfig({ ...config, directorOfSurveysName: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-serif focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Approval Date</label>
                    <input
                      type="text"
                      value={config.directorOfSurveysDate}
                      onChange={(e) => setConfig({ ...config, directorOfSurveysDate: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'grid' && (
            <div className="max-w-3xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
                    <Compass className="w-4 h-4" /> 4-Line Grid Intersections & Centering
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Controls the 4 intersecting Easting/Northing lines forming the square around the plot.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleAutoCenterGrid(1000)}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Auto-Center 1,000 ft Grid
                  </button>
                  <button
                    onClick={() => handleAutoCenterGrid(500)}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Auto-Center 500 ft Grid
                  </button>
                </div>
              </div>

              {/* 4 Intersection Corners Matrix */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-4">
                <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Corner Intersections Matrix (Ghana Grid Survey Feet)
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                    <div className="text-[11px] font-bold text-amber-400 mb-1">Top-Left Corner</div>
                    <div>Easting: <span className="text-slate-100 font-bold">{config.eastingMin.toLocaleString()}</span></div>
                    <div>Northing: <span className="text-slate-100 font-bold">{config.northingMax.toLocaleString()}</span></div>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                    <div className="text-[11px] font-bold text-amber-400 mb-1">Top-Right Corner</div>
                    <div>Easting: <span className="text-slate-100 font-bold">{config.eastingMax.toLocaleString()}</span></div>
                    <div>Northing: <span className="text-slate-100 font-bold">{config.northingMax.toLocaleString()}</span></div>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                    <div className="text-[11px] font-bold text-amber-400 mb-1">Bottom-Left Corner</div>
                    <div>Easting: <span className="text-slate-100 font-bold">{config.eastingMin.toLocaleString()}</span></div>
                    <div>Northing: <span className="text-slate-100 font-bold">{config.northingMin.toLocaleString()}</span></div>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                    <div className="text-[11px] font-bold text-amber-400 mb-1">Bottom-Right Corner</div>
                    <div>Easting: <span className="text-slate-100 font-bold">{config.eastingMax.toLocaleString()}</span></div>
                    <div>Northing: <span className="text-slate-100 font-bold">{config.northingMin.toLocaleString()}</span></div>
                  </div>
                </div>

                {/* Direct Coordinate Inputs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div>
                    <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Easting Min (ft)</label>
                    <input
                      type="number"
                      step={500}
                      value={config.eastingMin}
                      onChange={(e) => setConfig({ ...config, eastingMin: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Easting Max (ft)</label>
                    <input
                      type="number"
                      step={500}
                      value={config.eastingMax}
                      onChange={(e) => setConfig({ ...config, eastingMax: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Northing Min (ft)</label>
                    <input
                      type="number"
                      step={500}
                      value={config.northingMin}
                      onChange={(e) => setConfig({ ...config, northingMin: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Northing Max (ft)</label>
                    <input
                      type="number"
                      step={500}
                      value={config.northingMax}
                      onChange={(e) => setConfig({ ...config, northingMax: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-mono font-bold"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'preview' && (
            <div className="flex flex-col items-center justify-center">
              {/* Printable Standard A4 Cadastral Plan Sheet Container */}
              <div
                ref={printRef}
                id="cadastral-print-sheet"
                style={{ width: '794px', minHeight: '1123px' }}
                className="bg-white text-black font-serif p-8 shadow-2xl relative select-none border border-neutral-300"
              >
                {/* 1. Master Outer Border with Neatline */}
                <div className="border-[2px] border-black w-full h-full p-4 flex flex-col justify-between" style={{ minHeight: '1050px' }}>
                  {/* Top Block: Title, Clients & Subtitle */}
                  <div className="text-center border-b-2 border-black pb-3">
                    <h1 className="text-2xl font-bold tracking-widest uppercase font-serif mb-1">
                      {config.title}
                    </h1>
                    <div className="text-sm font-semibold uppercase tracking-wider font-serif">
                      for <span className="font-bold">{config.clientNames}</span>
                    </div>
                    <div className="text-sm italic font-serif mt-0.5 text-neutral-800">
                      — {config.legendDescription} —
                    </div>

                    {/* Scale & Computed Area Bar */}
                    <div className="flex items-center justify-between mt-2 pt-1.5 px-2 text-xs font-serif border-t border-neutral-400">
                      <div className="font-bold">{config.scaleText}</div>
                      <div className="font-bold">
                        Area = {area.acres.toFixed(2)} Acres Or {area.hectares.toFixed(2)} Hectares
                      </div>
                    </div>
                  </div>

                  {/* Locality / District / Region Header Grid */}
                  <div className="grid grid-cols-3 text-center border-b-2 border-black py-2 text-xs font-serif divide-x-2 divide-black">
                    <div className="px-2">
                      <div className="font-bold uppercase tracking-wider">LOCALITY</div>
                      <div className="font-serif font-semibold text-sm uppercase mt-0.5">{config.locality}</div>
                    </div>
                    <div className="px-2">
                      <div className="font-bold uppercase tracking-wider">DISTRICT</div>
                      <div className="font-serif font-semibold text-sm uppercase mt-0.5">{config.district}</div>
                    </div>
                    <div className="px-2">
                      <div className="font-bold uppercase tracking-wider">REGION</div>
                      <div className="font-serif font-semibold text-sm uppercase mt-0.5">{config.region}</div>
                    </div>
                  </div>

                  {/* Main Cadastral Map Canvas & 4-Line Grid Intersections */}
                  <div className="relative flex-1 my-3 flex flex-col items-center justify-center min-h-[580px]">
                    {/* SVG Map Rendering with Exact Standard Intersecting Grid Lines */}
                    <svg
                      width={mapBoxWidth}
                      height={mapBoxHeight}
                      viewBox={`0 0 ${mapBoxWidth} ${mapBoxHeight}`}
                      className="overflow-visible"
                    >
                      {/* Grid Outer Neatlines */}
                      <rect
                        x={gridMarginX}
                        y={gridMarginY}
                        width={gridInnerWidth}
                        height={gridInnerHeight}
                        fill="#fafafa"
                        stroke="#000000"
                        strokeWidth="1.5"
                      />

                      {/* 4 Intersecting Grid Lines (Left, Right, Top, Bottom) */}
                      {/* Vertical Left Line (Easting Min) */}
                      <line
                        x1={toSvgX(config.eastingMin)}
                        y1={gridMarginY - 15}
                        x2={toSvgX(config.eastingMin)}
                        y2={mapBoxHeight - gridMarginY + 15}
                        stroke="#000000"
                        strokeWidth="0.8"
                      />
                      {/* Vertical Right Line (Easting Max) */}
                      <line
                        x1={toSvgX(config.eastingMax)}
                        y1={gridMarginY - 15}
                        x2={toSvgX(config.eastingMax)}
                        y2={mapBoxHeight - gridMarginY + 15}
                        stroke="#000000"
                        strokeWidth="0.8"
                      />

                      {/* Horizontal Top Line (Northing Max) */}
                      <line
                        x1={gridMarginX - 15}
                        y1={toSvgY(config.northingMax)}
                        x2={mapBoxWidth - gridMarginX + 15}
                        y2={toSvgY(config.northingMax)}
                        stroke="#000000"
                        strokeWidth="0.8"
                      />
                      {/* Horizontal Bottom Line (Northing Min) */}
                      <line
                        x1={gridMarginX - 15}
                        y1={toSvgY(config.northingMin)}
                        x2={mapBoxWidth - gridMarginX + 15}
                        y2={toSvgY(config.northingMin)}
                        stroke="#000000"
                        strokeWidth="0.8"
                      />

                      {/* Top Grid Labels */}
                      <text
                        x={toSvgX(config.eastingMin)}
                        y={gridMarginY - 22}
                        textAnchor="middle"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.eastingMin}
                      </text>
                      <text
                        x={toSvgX(config.eastingMax)}
                        y={gridMarginY - 22}
                        textAnchor="middle"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.eastingMax}
                      </text>

                      {/* Bottom Grid Labels */}
                      <text
                        x={toSvgX(config.eastingMin)}
                        y={mapBoxHeight - gridMarginY + 30}
                        textAnchor="middle"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.eastingMin}
                      </text>
                      <text
                        x={toSvgX(config.eastingMax)}
                        y={mapBoxHeight - gridMarginY + 30}
                        textAnchor="middle"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.eastingMax}
                      </text>

                      {/* Left Grid Labels */}
                      <text
                        x={gridMarginX - 22}
                        y={toSvgY(config.northingMax) + 4}
                        textAnchor="end"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.northingMax}
                      </text>
                      <text
                        x={gridMarginX - 22}
                        y={toSvgY(config.northingMin) + 4}
                        textAnchor="end"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.northingMin}
                      </text>

                      {/* Right Grid Labels */}
                      <text
                        x={mapBoxWidth - gridMarginX + 22}
                        y={toSvgY(config.northingMax) + 4}
                        textAnchor="start"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.northingMax}
                      </text>
                      <text
                        x={mapBoxWidth - gridMarginX + 22}
                        y={toSvgY(config.northingMin) + 4}
                        textAnchor="start"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.northingMin}
                      </text>

                      {/* Draw Parcel Polygon with Pink Edging */}
                      {config.beacons.length >= 3 && (
                        <>
                          <polygon
                            points={polygonPointsSvg}
                            fill="#fdf2f8"
                            fillOpacity="0.6"
                            stroke="#ec4899"
                            strokeWidth="4"
                            strokeLinejoin="round"
                          />
                          <polygon
                            points={polygonPointsSvg}
                            fill="none"
                            stroke="#000000"
                            strokeWidth="1.2"
                            strokeDasharray="4, 3"
                          />
                        </>
                      )}

                      {/* Render Beacons (Circles & Survey Labels) */}
                      {config.beacons.map((b, idx) => {
                        const bx = toSvgX(b.eastingFt);
                        const by = toSvgY(b.northingFt);
                        return (
                          <g key={b.id || idx}>
                            <circle cx={bx} cy={by} r="3.5" fill="#000" stroke="#fff" strokeWidth="1" />
                            <text
                              x={idx % 2 === 0 ? bx - 8 : bx + 8}
                              y={by - 6}
                              textAnchor={idx % 2 === 0 ? 'end' : 'start'}
                              className="text-[9px] font-serif font-bold tracking-tight"
                              fill="#000"
                            >
                              {b.name}
                            </text>
                          </g>
                        );
                      })}
                    </svg>

                    {/* Standard North Arrow (Left Side) */}
                    <div className="absolute left-2 top-24 flex flex-col items-center select-none text-center">
                      <div className="relative flex flex-col items-center">
                        <svg width="24" height="65" viewBox="0 0 24 65">
                          <polygon points="12,0 20,40 12,32 4,40" fill="#000" />
                          <line x1="12" y1="32" x2="12" y2="60" stroke="#000" strokeWidth="1.5" />
                        </svg>
                        <span className="font-serif font-black text-sm -mt-1">N</span>
                      </div>
                      <div className="text-[7.5px] italic font-serif leading-tight mt-1 text-center whitespace-pre-line text-neutral-800">
                        {config.referenceMeridian}
                      </div>
                    </div>

                    {/* Boundary Schedule / Beacon Table (Placed top-right inside canvas area) */}
                    <div className="absolute top-2 right-4 bg-white/95 border border-black p-1.5 shadow-sm max-w-[340px]">
                      <div className="text-[8px] font-bold font-serif text-center uppercase tracking-wider border-b border-black pb-0.5 mb-1">
                        PLAN DATA
                      </div>
                      <table className="w-full text-[7.5px] font-mono border-collapse">
                        <thead>
                          <tr className="border-b border-black text-neutral-800">
                            <th className="px-1 text-left">BEACON<br/>FROM</th>
                            <th className="px-1 text-right">NORTHINGS(X)<br/>(FEET)</th>
                            <th className="px-1 text-right">EASTINGS(Y)<br/>(FEET)</th>
                            <th className="px-1 text-center">BEARING<br/>DEG. MIN.</th>
                            <th className="px-1 text-right">DISTANCE<br/>(FEET)</th>
                            <th className="px-1 text-right">BEACON<br/>TO</th>
                          </tr>
                        </thead>
                        <tbody>
                          {boundarySchedule.map((row, idx) => (
                            <tr key={idx} className="border-b border-neutral-200">
                              <td className="px-1 py-0.5 text-left font-semibold">{row.beaconFrom}</td>
                              <td className="px-1 py-0.5 text-right">{row.northingX.toFixed(2)}</td>
                              <td className="px-1 py-0.5 text-right">{row.eastingY.toFixed(2)}</td>
                              <td className="px-1 py-0.5 text-center">
                                {row.bearingDeg.toString().padStart(3, '0')} {row.bearingMin.toString().padStart(2, '0')}
                              </td>
                              <td className="px-1 py-0.5 text-right">{row.distanceFt.toFixed(1)}</td>
                              <td className="px-1 py-0.5 text-right font-semibold">{row.beaconTo}</td>
                            </tr>
                          ))}
                          {config.tieLines?.map((tie, idx) => (
                            <tr key={`tie_${idx}`} className="border-t border-black text-neutral-700 bg-neutral-50 font-semibold">
                              <td className="px-1 py-0.5 text-left">{tie.beaconFrom}</td>
                              <td className="px-1 py-0.5 text-right">{tie.northingX.toFixed(2)}</td>
                              <td className="px-1 py-0.5 text-right">{tie.eastingY.toFixed(2)}</td>
                              <td className="px-1 py-0.5 text-center">
                                {tie.bearingDeg.toString().padStart(3, '0')} {tie.bearingMin.toString().padStart(2, '0')}
                              </td>
                              <td className="px-1 py-0.5 text-right">{tie.distanceFt.toLocaleString()}</td>
                              <td className="px-1 py-0.5 text-right">{tie.beaconTo}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Regional Surveyor Red Stamp Watermark */}
                    <div className="absolute bottom-6 right-6 transform -rotate-12 border-2 border-red-600 px-4 py-2 rounded-lg text-center opacity-85 select-none pointer-events-none">
                      <div className="text-[10px] font-black uppercase text-red-600 tracking-wider">
                        APPROVED BY
                      </div>
                      <div className="text-xs font-black uppercase text-red-600 tracking-widest">
                        THE REGIONAL SURVEYOR
                      </div>
                      <div className="text-[9px] font-bold text-red-600">{config.regionalSurveyorOffice}</div>
                    </div>
                  </div>

                  {/* Bottom Footer: Surveyor Certificate & Regional Approvals */}
                  <div className="border-t-2 border-black grid grid-cols-3 divide-x-2 divide-black text-xs font-serif pt-2 min-h-[140px]">
                    {/* Left: Licensed Surveyor Certification & Circular Seal */}
                    <div className="pr-3 flex flex-col justify-between">
                      <p className="text-[8px] italic leading-tight font-serif text-neutral-800">
                        I, <span className="font-bold">{config.surveyorName}</span>, {config.surveyorType}, certify that this plan is faithfully and correctly executed and accurately shows the land within the limits of the description given to me by my client.
                      </p>

                      <div className="flex items-center justify-between mt-2 pt-1 border-t border-neutral-300">
                        <div className="text-[8px] font-mono">
                          Date: <span className="font-bold underline">{config.surveyDate}</span>
                        </div>
                        <div className="text-[8px] font-serif font-bold text-right">
                          {config.surveyorType} {config.surveyorLicenseNo}
                        </div>
                      </div>
                    </div>

                    {/* Center: Approved Seal Box */}
                    <div className="px-3 flex flex-col items-center justify-center text-center">
                      <div className="text-[9px] font-bold uppercase tracking-widest text-neutral-600">
                        APPROVED SEAL
                      </div>
                      <div className="w-16 h-16 rounded-full border border-dashed border-neutral-400 mt-2 flex items-center justify-center text-[8px] text-neutral-400">
                        Official Seal
                      </div>
                    </div>

                    {/* Right: Regional Surveyor Sign-Off */}
                    <div className="pl-3 flex flex-col justify-between">
                      <div className="text-[9px] font-bold uppercase tracking-widest text-neutral-800 text-center">
                        APPROVED BY
                      </div>

                      <div className="text-center my-1">
                        <div className="font-serif italic font-bold text-sm text-blue-900">
                          {config.directorOfSurveysName}
                        </div>
                        <div className="text-[8px] font-mono text-neutral-600">
                          {config.directorOfSurveysDate}
                        </div>
                      </div>

                      <div className="text-center border-t border-neutral-400 pt-1 text-[8px] font-serif leading-tight">
                        <div className="font-bold">Regional Surveyor, ({config.regionalSurveyorOffice.substring(0, 6)})</div>
                        <div className="italic text-neutral-600">for: Director of Surveys</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Actions */}
        <div className="px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            {exportNotice ? (
              <span className="text-emerald-400 font-bold flex items-center gap-1.5 animate-pulse">
                <Check className="w-4 h-4" /> {exportNotice}
              </span>
            ) : (
              <span>
                Standard 4-Grid Intersection Scale: <strong>1:2500</strong> on A4 Sheet (EPSG:2136)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-colors cursor-pointer flex items-center gap-2"
            >
              <Printer className="w-4 h-4" /> Print / Save as PDF
            </button>
            <button
              onClick={handleDownloadPng}
              disabled={isExporting}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-bold transition-all shadow-lg shadow-amber-500/20 cursor-pointer flex items-center gap-2"
            >
              <Download className="w-4 h-4" /> {isExporting ? 'Generating...' : 'Export High-Res PNG'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
