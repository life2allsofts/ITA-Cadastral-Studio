import React, { useState } from 'react';
import { X, BookOpen, Code, Compass, FileSpreadsheet, MapPin, Download, ChevronRight, ChevronLeft, Sparkles, Minimize2, Maximize2, Pencil, Grid, Layers, FileText, BoxSelect } from 'lucide-react';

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
      title: '1. Code to Map (Python)',
      icon: <Code className="w-5 h-5 text-amber-400" />,
      content: (
        <div className="space-y-2.5 text-xs leading-relaxed text-slate-300">
          <p>
            MapForge parses Python script files containing geospatial structures like
            <code className="text-amber-400 bg-slate-950 px-1 py-0.5 rounded font-mono ml-1">clusters = [...]</code> or
            <code className="text-amber-400 bg-slate-950 px-1 py-0.5 rounded font-mono ml-1">points = [...]</code>.
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[10px] text-slate-300 space-y-0.5">
            <p className="text-slate-500"># Example Python dictionary array supported:</p>
            <p className="text-amber-300">clusters = [</p>
            <p className="pl-3 text-emerald-400">{"{\"name\": \"Accra (1–9)\", \"lat\": 5.590, \"lon\": -0.182}"},</p>
            <p className="pl-3 text-emerald-400">{"{\"name\": \"Dodowa (10–13)\", \"lat\": 5.882, \"lon\": -0.093}"},</p>
            <p className="text-amber-300">]</p>
          </div>
          <p>
            Automatically extracts point labels, coordinates, figure titles from
            <code className="text-cyan-400 font-mono"> ax.set_title(...)</code>, and export filenames.
          </p>
        </div>
      ),
    },
    {
      title: "2. Ghana Grid EPSG:2136 Engine",
      icon: <Compass className="w-5 h-5 text-emerald-400" />,
      content: (
        <div className="space-y-2.5 text-xs leading-relaxed text-slate-300">
          <p>
            MapForge embeds authoritative research by <strong className="text-amber-300">Isaac Tetteh-Apotey</strong> for
            Ghana's National Grid transformation (War Office Transverse Mercator, Gold Coast Survey Feet):
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1 font-mono text-[10px]">
            <div className="flex justify-between">
              <span className="text-slate-500">CRS Identifier:</span>
              <span className="text-emerald-400 font-bold">EPSG:2136</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Survey Foot Ratio:</span>
              <span className="text-slate-200">1 ft = 0.3047997101815088 m</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">False Easting:</span>
              <span className="text-slate-200">900,000 Gold Coast Ft</span>
            </div>
          </div>
          <p>
            Paste Easting/Northing columns in CSV or use the interactive calculator to transform points instantly.
          </p>
        </div>
      ),
    },
    {
      title: '3. Cadastral Site Plan Studio (v2.1.0)',
      icon: <FileText className="w-5 h-5 text-pink-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>
            Generate standardized site plans complying with <strong className="text-pink-300">Ghana Lands Commission (Survey & Mapping Division)</strong> requirements:
          </p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>
              <strong className="text-pink-400">Adjustable Footer Columns & Expanded Seal (v2.1.0):</strong> Drag the vertical borders between footer columns to dynamically adjust column widths. The Approved Seal column is cleanly expanded to the right and left completely empty for official physical stamping.
            </li>
            <li>
              <strong className="text-amber-400">Universal Bottom Section Editing (v2.1.0):</strong> Every text element in the footer—licensed surveyor declaration, dates, license numbers, signature lines, approval titles, and regional surveyor codes—is fully editable on double-click.
            </li>
            <li>
              <strong className="text-cyan-400">Movable Table & North Arrow:</strong> Lift and drag both the Plan Data table and the True North arrow anywhere on the cadastral canvas.
            </li>
            <li>
              <strong className="text-emerald-400">Intersecting Grid Table & Auto-Scaling Text:</strong> Clean row and column intersecting lines with automatic font size reduction/scaling when columns or rows expand.
            </li>
            <li>
              <strong className="text-yellow-400">CSV Cadastral Importer:</strong> Import coordinates as <code className="text-amber-300 font-mono">northing, easting, beacon</code>, configure boundary traverse vs tie lines, and auto-calculate bearings.
            </li>
            <li>
              <strong className="text-purple-400">Inquiry & Measure Suite:</strong> Interactive Measure tool (verify 1,000 ft grid intervals), Area Calculator, Coordinate Generator, and Volume computation with dockable bottom terminal.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: '4. Spatial Drawing Suite',
      icon: <Pencil className="w-5 h-5 text-purple-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>Use the floating drawing toolbar or top navigation menu:</p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>
              <strong className="text-amber-400">Point Tool:</strong> Click map to add customized points with custom labels.
            </li>
            <li>
              <strong className="text-blue-400">Line Tool:</strong> Click two or more vertices to form transects with live distance meters.
            </li>
            <li>
              <strong className="text-purple-400">Polygon Tool:</strong> Click points to draw closed areas with auto-closing polygon detector.
            </li>
            <li>
              <strong className="text-pink-400">Cadastral Box:</strong> Click 4 corners to fit a cadastral bounding box.
            </li>
            <li>
              <strong className="text-indigo-400">Freehand Sketch:</strong> Hold click and drag mouse freely across canvas.
            </li>
            <li>
              <strong className="text-cyan-400">Undo/Redo:</strong> Instant step history while creating shapes.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: '5. Dual Grid Overlays & Top Navigation',
      icon: <Grid className="w-5 h-5 text-cyan-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>Extensible navigation and visual tools:</p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>
              <strong className="text-purple-400">Top Navigation Bar:</strong> Categorized dropdowns for Data, Drawing, Overlays & HUD, Map Style, and Exports.
            </li>
            <li>
              <strong className="text-cyan-400">Dual Grid Lines:</strong> Toggle Geo Grid (WGS84 Lat/Lon) and Ghana National Grid (EPSG:2136) independently with non-overlapping boundary badges.
            </li>
            <li>
              <strong className="text-yellow-400">Live Coordinate Inspector:</strong> Real-time cursor coordinates in top menu bar and bottom HUD with 1-click clipboard copy.
            </li>
            <li>
              <strong className="text-emerald-400">Right Menu Drawer:</strong> Access all tools, cadastral plan generator, and theme settings.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: '6. Multi-Format Vector & Raster Exports',
      icon: <Download className="w-5 h-5 text-amber-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>Export spatial datasets and graphics for research publications and official submissions:</p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>
              <strong className="text-pink-400">Cadastral A4 Print:</strong> High-resolution print-ready site plans formatted to official Lands Commission standards.
            </li>
            <li>
              <strong className="text-emerald-400">Vector Exports:</strong> GeoJSON, KML (Google Earth), CSV, and SVG.
            </li>
            <li>
              <strong className="text-amber-400">High-Res PNG:</strong> Capture live map rendering with legends and title badges.
            </li>
            <li>
              <strong className="text-cyan-400">CodeToMap TS:</strong> Export data back into TypeScript cluster definitions.
            </li>
            <li>
              <strong className="text-purple-400">BibTeX Citation:</strong> Copy publication citation (DOI: 10.5281/zenodo.18133088).
            </li>
          </ul>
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

  // Small Non-blocking Floating Window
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

        {currentStep === 0 && (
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
