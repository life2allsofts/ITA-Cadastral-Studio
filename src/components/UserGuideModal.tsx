import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Code,
  Compass,
  FileSpreadsheet,
  MapPin,
  Download,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Minimize2,
  Maximize2,
  Pencil,
  Grid,
  Layers,
  FileText,
  BoxSelect,
  Terminal,
  Sliders,
  Ruler,
  Split,
  Mountain,
  Crosshair,
  MousePointer,
  ZoomIn,
  CheckCircle,
} from 'lucide-react';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTrySampleCode: () => void;
}

export const UserGuideModal: React.FC<UserGuideModalProps> = ({
  isOpen,
  onClose,
  onTrySampleCode,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isMinimized, setIsMinimized] = useState(false);

  if (!isOpen) return null;

  const steps = [
    {
      title: '1. Dual Workspace Modes (v3.1.7)',
      icon: <Compass className="w-5 h-5 text-amber-400" />,
      content: (
        <div className="space-y-2.5 text-xs leading-relaxed text-slate-300">
          <p>
            MapForge v3.1.7 provides an optimized dual-engine spatial drafting suite with a dedicated <strong className="text-amber-300">Workspace Switcher</strong> in the top header:
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[11px]">
            <div className="flex items-center justify-between text-slate-200">
              <span className="text-emerald-400 font-bold">🌍 Web GIS Mode:</span>
              <span className="text-slate-400">Leaflet satellite basemaps & spatial overlays</span>
            </div>
            <div className="flex items-center justify-between text-slate-200">
              <span className="text-pink-400 font-bold">📐 Cadastral Studio (CAD):</span>
              <span className="text-slate-400">Full-fledged survey CAD drafting canvas</span>
            </div>
          </div>
          <p>
            Switch seamlessly between real-world satellite imagery and precision vector engineering at any time.
          </p>
        </div>
      ),
    },
    {
      title: '2. Spatial Inquiry & Precision Drawing (New in v3.1.7)',
      icon: <Crosshair className="w-5 h-5 text-cyan-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>
            The new <strong className="text-cyan-300">Inquiry & Drawing Suite</strong> gives you instant spatial measurements on the map:
          </p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>
              <strong className="text-cyan-300">Coordinate Extraction Tool:</strong> Click any building corner, beacon, or parcel boundary on the map to inspect Ghana National Grid (EPSG:2136 Easting & Northing in feet) and WGS84 (Lat/Lon).
            </li>
            <li>
              <strong className="text-pink-300">Live Area Calculation Tool:</strong> Point-and-click polygon vertices with live arrow precision. A dynamic floating HUD calculates area in Acres, Sq Ft, Sq Meters, Hectares, and Perimeter.
            </li>
            <li>
              <strong className="text-amber-300">Undo & Redo Engine:</strong> Full keyboard and on-screen history controls (<kbd className="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">Ctrl+Z</kbd> / <kbd className="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">Ctrl+Y</kbd>) while drawing.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: '3. Mobile Pinch-to-Zoom & Touch Gestures (v3.1.7)',
      icon: <ZoomIn className="w-5 h-5 text-emerald-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>
            MapForge now delivers full mobile touch gesture parity across all viewports:
          </p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>
              <strong className="text-emerald-300">Cadastral Plan Sheet Pinch-to-Zoom:</strong> Use two fingers to pinch-in and pinch-out on the official cadastral plan sheet preview on any smartphone or tablet.
            </li>
            <li>
              <strong className="text-cyan-300">CAD Studio Touch Panning & Pinching:</strong> Smooth two-finger zoom and drag navigation across vector survey canvases.
            </li>
            <li>
              <strong className="text-amber-300">Long-Press Touch Editing:</strong> Long press (450ms) on any beacon marker to open the quick rename and coordinate editor.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: '4. Surveyor Precision & Bearing Formatting',
      icon: <Ruler className="w-5 h-5 text-amber-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>
            Statutory surveying options in the <strong className="text-amber-300">Settings Drawer</strong>:
          </p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>
              <strong className="text-amber-400">Whole Circle Bearing (WCB):</strong> Toggle between DMS (<code className="text-amber-300 font-mono">DDD° MM' SS"</code>) and DM (<code className="text-amber-300 font-mono">DDD° MM'</code>) azimuth formats.
            </li>
            <li>
              <strong className="text-emerald-400">Distance Decimal Precision:</strong> Choose between 0 to 4 decimal places for statutory surveyor plans.
            </li>
            <li>
              <strong className="text-blue-400">Top Bar Live Inspector:</strong> Real-time Ghana Grid Easting/Northing & Lat/Lon cursor tracker with 1-click clipboard copying.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: '5. Cadastral Studio CAD Workspace',
      icon: <Sliders className="w-5 h-5 text-pink-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>
            A high-performance CAD interface designed for licensed surveyors and geomatics engineers:
          </p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>
              <strong className="text-amber-300">Categorized Navigation:</strong> Instant pull-down menus for <em>File</em>, <em>Draw</em>, <em>COGO</em>, <em>Tools</em>, and <em>Help</em>.
            </li>
            <li>
              <strong className="text-emerald-300">Interactive Precision Canvas:</strong> Smooth pan, zoom, grid snaps (1,000 ft / 500 ft / 100 ft), vertex snapping, distance measuring, and multi-beacon drag positioning.
            </li>
            <li>
              <strong className="text-cyan-300">Left CAD Toolbox:</strong> Quick-select modes for Select, Beacon, Boundary Polyline, Radiation, Distance Measure, Road Setback, Lot Subdivision, and Profile Transects.
            </li>
            <li>
              <strong className="text-yellow-300">Right Boundary Schedule:</strong> Live auto-computed Whole Circle Bearings (WCB), distances, multi-unit acreage, hectares, and perches.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: '6. Surveyor COGO & Traverse Engine',
      icon: <Ruler className="w-5 h-5 text-emerald-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>Complete coordinate geometry suite with statutory precision thresholds:</p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>
              <strong className="text-amber-400">Forward Radiation:</strong> Radiate new boundary pillars from any base point using Whole Circle Bearing (<code className="text-amber-300 font-mono">D° M' S"</code>) and horizontal distance.
            </li>
            <li>
              <strong className="text-emerald-400">Bowditch Compass Rule Adjustment:</strong> Perform closed traverse closure computations, calculate linear misclosure, precision ratio (e.g. 1:15,000), and auto-distribute corrections.
            </li>
            <li>
              <strong className="text-blue-400">Inverse Calculations:</strong> Instant forward bearing, back bearing (+180°), $\Delta E$, $\Delta N$, and distance between any two selected stations.
            </li>
            <li>
              <strong className="text-purple-400">Road Buffer & Setback:</strong> Generate 50 ft or custom statutory road reservation buffer lines along centerlines.
            </li>
            <li>
              <strong className="text-pink-400">Proportional Parcel Subdivision:</strong> Automatically partition cadastral plots into equal parcels or custom lot counts.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: '7. AutoCAD DXF & Elevation Profiles',
      icon: <Mountain className="w-5 h-5 text-indigo-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>Seamless CAD interoperability and terrain cross-sections:</p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>
              <strong className="text-amber-400">AutoCAD R12 ASCII DXF Export & Import:</strong> Generates industry-standard DXF files with dedicated layers (<code>SURVEY_BOUNDARY</code>, <code>BEACONS</code>, <code>BEACON_LABELS</code>, <code>BEARINGS_DISTANCES</code>, <code>GRID_NET</code>) for AutoCAD, Civil 3D, QGIS, and Carlson Survey.
            </li>
            <li>
              <strong className="text-cyan-400">Elevation Profile Generator:</strong> Generate terrain cross-section stations along any boundary transect, displaying chainage stations (e.g. <code>0+00</code>, <code>1+50</code>), slope gradients (%), and min/max elevation deltas.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: '8. Cadastral Site Plan Studio (A4–A0 Standard & Custom Grid)',
      icon: <FileText className="w-5 h-5 text-pink-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>
            Standardized site plans complying with <strong className="text-pink-300">Ghana Lands Commission (Survey & Mapping Division)</strong>:
          </p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>
              <strong className="text-emerald-400">Scale & Grid Interval Auto-Adjustment:</strong> Scales from 1:1,250 (2,000 ft grid), 1:2,500 (1,000 ft grid), 1:5,000 (500 ft grid), 1:10,000 (250 ft grid) up to 1:100,000 with automatic recalculation.
            </li>
            <li>
              <strong className="text-cyan-400">Movable Grid Text & Line Extension:</strong> Drag Easting and Northing coordinate labels freely, with automated leader lines connecting to shifted annotations.
            </li>
            <li>
              <strong className="text-purple-400">Custom Starting & Ending Eastings/Northings:</strong> Specify exact start/end grid coordinates in the Grid Setup tab to customize layout grid boundaries.
            </li>
            <li>
              <strong className="text-pink-400">Adjustable Footer Columns & Approved Seal:</strong> Drag vertical borders between footer columns to dynamically adjust widths. Approved Seal column is cleanly formatted for official physical stamping.
            </li>
            <li>
              <strong className="text-cyan-400">Movable Table & North Arrow:</strong> Lift and drag both the Plan Data table and the True North arrow anywhere on the cadastral canvas without clipping.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: "9. Code to Map & Ghana Grid EPSG:2136",
      icon: <Code className="w-5 h-5 text-amber-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>
            MapForge embeds authoritative research by <strong className="text-amber-300">Isaac Tetteh-Apotey</strong> (DOI: 10.5281/zenodo.18133088) for Ghana National Grid transformations:
          </p>
          <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 space-y-1 font-mono text-[10px]">
            <div className="flex justify-between">
              <span className="text-slate-500">CRS Identifier:</span>
              <span className="text-emerald-400 font-bold">EPSG:2136</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Survey Foot Conversion:</span>
              <span className="text-slate-200">1 ft = 0.3047997101815088 m</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">False Easting:</span>
              <span className="text-slate-200">900,000 Gold Coast Feet</span>
            </div>
          </div>
          <p>
            Paste Python snippets (<code className="text-amber-300 font-mono">clusters = [...]</code>), CSV tables, GeoJSON, or KML for instant rendering.
          </p>
        </div>
      ),
    },
  ];

  // Minimized Widget Bar
  if (isMinimized) {
    return (
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[100000] bg-slate-900/95 border border-amber-500/60 px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-3 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setIsMinimized(false)}>
          <BookOpen className="w-4 h-4 text-amber-400 animate-pulse" />
          <span className="text-xs font-bold text-amber-300">
            Guide ({currentStep + 1}/{steps.length}): {steps[currentStep].title}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsMinimized(false)}
            className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Expand Guide Window"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Close Guide"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // Floating Window
  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[100000] w-80 sm:w-96 max-h-[85vh] bg-slate-900/95 border border-amber-500/50 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
      {/* Widget Header */}
      <div className="px-3.5 py-2.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between select-none">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-amber-400" />
          <span className="font-extrabold text-xs text-white">Interactive User Guide</span>
          <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
            {currentStep + 1}/{steps.length}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsMinimized(true)}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Minimize Window"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Close Guide"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Step Title Header */}
      <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800/80 flex items-center gap-2">
        {steps[currentStep].icon}
        <h3 className="font-bold text-xs text-amber-300">{steps[currentStep].title}</h3>
      </div>

      {/* Step Content */}
      <div className="p-4 overflow-y-auto max-h-[50vh] flex-1">
        {steps[currentStep].content}

        {currentStep === 8 && (
          <div className="mt-3 pt-3 border-t border-slate-800 flex justify-end">
            <button
              onClick={() => {
                onTrySampleCode();
                onClose();
              }}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Load Python Demo Code</span>
            </button>
          </div>
        )}
      </div>

      {/* Step Controls / Footer */}
      <div className="px-4 py-2.5 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between">
        <button
          onClick={() => setCurrentStep((prev) => Math.max(0, prev - 1))}
          disabled={currentStep === 0}
          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 text-slate-300 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Prev
        </button>

        {/* Progress dots */}
        <div className="flex items-center gap-1">
          {steps.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentStep(idx)}
              className={`w-2 h-2 rounded-full transition-all cursor-pointer ${
                currentStep === idx ? 'bg-amber-400 w-4' : 'bg-slate-700 hover:bg-slate-500'
              }`}
            />
          ))}
        </div>

        {currentStep < steps.length - 1 ? (
          <button
            onClick={() => setCurrentStep((prev) => Math.min(steps.length - 1, prev + 1))}
            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            onClick={onClose}
            className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            Got It!
          </button>
        )}
      </div>
    </div>
  );
};


