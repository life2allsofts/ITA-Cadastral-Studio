import React, { useState } from 'react';
import { X, BookOpen, Code, Compass, FileSpreadsheet, MapPin, Download, ChevronRight, ChevronLeft, Sparkles, Minimize2, Maximize2 } from 'lucide-react';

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
      title: '3. CSV, KML & GeoJSON Uploads',
      icon: <FileSpreadsheet className="w-5 h-5 text-purple-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>Import spatial datasets seamlessly using drag-and-drop or copy-pasting:</p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>
              <strong className="text-emerald-400">CSV Files:</strong> Supports WGS84 (<code className="font-mono text-slate-200">lat, lon</code>) & Ghana Grid (<code className="font-mono text-slate-200">northing, easting</code>).
            </li>
            <li>
              <strong className="text-purple-400">KML/KMZ:</strong> Google Earth Placemarks and LineString transects.
            </li>
            <li>
              <strong className="text-cyan-400">GeoJSON:</strong> Standard FeatureCollection geometries.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: '4. Interactive Map & Lat/Lon Grid',
      icon: <MapPin className="w-5 h-5 text-cyan-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>Explore geospatial features while interacting with the live map behind:</p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>
              <strong className="text-cyan-400">Grid Overlay:</strong> Toggle dynamic Lat/Lon coordinate lines directly on map.
            </li>
            <li>
              <strong className="text-amber-400">Top Left Menu:</strong> Switch between Code, CSV, KML, GeoJSON & Table tools.
            </li>
            <li>
              <strong className="text-emerald-400">Live Inspector:</strong> Hover across map to inspect real-time WGS84 & Ghana Grid Easting/Northing.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: '5. High-Res Figure Export',
      icon: <Download className="w-5 h-5 text-amber-400" />,
      content: (
        <div className="space-y-2 text-xs leading-relaxed text-slate-300">
          <p>Prepare figures for publications or survey reports:</p>
          <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
            <li>Export high-DPI PNG figures with customized title, legend, and inspector elements.</li>
            <li>Export GeoJSON, KML, and dual-coordinate CSV files.</li>
            <li>Copy manuscript BibTeX citations (DOI: 10.5281/zenodo.18133088).</li>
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
            Guide ({currentStep + 1}/5): {steps[currentStep].title}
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

      {/* Step Progress Dots */}
      <div className="px-4 py-2 bg-slate-900/80 border-b border-slate-800/80 flex items-center justify-between">
        <span className="text-[10px] font-bold text-amber-400 tracking-wider uppercase">
          Step {currentStep + 1}
        </span>
        <div className="flex gap-1.5">
          {steps.map((_, idx) => (
            <span
              key={idx}
              onClick={() => setCurrentStep(idx)}
              className={`h-1.5 rounded-full cursor-pointer transition-all ${
                idx === currentStep ? 'w-5 bg-amber-400' : 'w-1.5 bg-slate-700 hover:bg-slate-600'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Step Body */}
      <div className="p-4 flex-1 overflow-y-auto space-y-3 max-h-72 sm:max-h-80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 shrink-0">
            {steps[currentStep].icon}
          </div>
          <h3 className="font-extrabold text-xs text-white leading-tight">{steps[currentStep].title}</h3>
        </div>

        <div>{steps[currentStep].content}</div>
      </div>

      {/* Widget Footer Controls */}
      <div className="p-3 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between gap-2">
        <button
          onClick={() => setCurrentStep((prev) => Math.max(0, prev - 1))}
          disabled={currentStep === 0}
          className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-[11px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Prev
        </button>

        {currentStep === 0 && (
          <button
            onClick={() => {
              onTrySampleCode();
            }}
            className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Sparkles className="w-3 h-3 text-amber-400" /> Try Code
          </button>
        )}

        {currentStep < steps.length - 1 ? (
          <button
            onClick={() => setCurrentStep((prev) => Math.min(steps.length - 1, prev + 1))}
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
          >
            Start Mapping
          </button>
        )}
      </div>
    </div>
  );
};

