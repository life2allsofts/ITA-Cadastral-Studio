import React, { useState } from 'react';
import { X, BookOpen, Code, Compass, FileSpreadsheet, MapPin, Download, CheckCircle2, ChevronRight, ChevronLeft, Sparkles } from 'lucide-react';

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

  if (!isOpen) return null;

  const steps = [
    {
      title: '1. Code to Map (Python Matplotlib/Folium)',
      icon: <Code className="w-6 h-6 text-amber-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            MapForge parses Python script files containing geospatial data structures like
            <code className="text-amber-400 bg-slate-900 px-1.5 py-0.5 rounded font-mono ml-1">clusters = [...]</code> or
            <code className="text-amber-400 bg-slate-900 px-1.5 py-0.5 rounded font-mono ml-1">points = [...]</code>.
          </p>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 space-y-1">
            <p className="text-slate-500"># Example Python dictionary array supported:</p>
            <p className="text-amber-300">clusters = [</p>
            <p className="pl-4 text-emerald-400">{"{\"name\": \"Accra (1–9)\", \"lat\": 5.590, \"lon\": -0.182}"},</p>
            <p className="pl-4 text-emerald-400">{"{\"name\": \"Dodowa (10–13)\", \"lat\": 5.882, \"lon\": -0.093}"},</p>
            <p className="text-amber-300">]</p>
          </div>
          <p>
            The parser automatically extracts point labels, latitude/longitude, figure titles from
            <code className="text-cyan-400 font-mono"> ax.set_title(...)</code>, and export filenames from
            <code className="text-cyan-400 font-mono"> plt.savefig(...)</code>.
          </p>
        </div>
      ),
    },
    {
      title: "2. Ghana Grid EPSG:2136 Projection Engine",
      icon: <Compass className="w-6 h-6 text-emerald-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            MapForge embeds authoritative research by <strong className="text-amber-300">Isaac Tetteh-Apotey</strong> for
            Ghana's National Grid transformation (War Office Transverse Mercator, Gold Coast Survey Feet):
          </p>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1 font-mono text-[11px]">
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
            Simply paste Easting/Northing columns in CSV or use the interactive calculator to transform survey points instantly.
          </p>
        </div>
      ),
    },
    {
      title: '3. CSV, KML & GeoJSON File Uploads',
      icon: <FileSpreadsheet className="w-6 h-6 text-purple-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>Import spatial datasets seamlessly using drag-and-drop or copy-pasting:</p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
            <li>
              <strong className="text-emerald-400">CSV Files:</strong> Supports column auto-detection for WGS84
              (<code className="font-mono text-slate-200">lat, lon</code>) and Ghana Grid (<code className="font-mono text-slate-200">northing, easting</code>).
            </li>
            <li>
              <strong className="text-purple-400">KML/KMZ:</strong> Google Earth Placemarks and LineString transects.
            </li>
            <li>
              <strong className="text-cyan-400">GeoJSON:</strong> Standard FeatureCollection and Feature geometries.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: '4. Interactive Map Workspace & Inspector',
      icon: <MapPin className="w-6 h-6 text-cyan-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>Explore your geospatial features with clean, uncluttered tools:</p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
            <li>
              <strong className="text-amber-400">Top-Left Hamburger Menu:</strong> Access Code, CSV, KML, GeoJSON, and Data Inspector tools.
            </li>
            <li>
              <strong className="text-cyan-400">Top-Right Hamburger Menu:</strong> Manage Version info, Theme Palettes, Dark Mode, and Settings.
            </li>
            <li>
              <strong className="text-emerald-400">Live Cursor HUD:</strong> Move mouse across map to view real-time WGS84 & Ghana Grid Easting/Northing.
            </li>
          </ul>
        </div>
      ),
    },
    {
      title: '5. High-Resolution Figure Export & Citations',
      icon: <Download className="w-6 h-6 text-amber-400" />,
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>Prepare figures for journal publications or survey reports:</p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
            <li>Export high-DPI 300 DPI PNG figures with map title, scale, and citation watermark.</li>
            <li>Export GeoJSON, KML, and CSV files (including both WGS84 and Ghana Grid coordinates).</li>
            <li>Copy manuscript BibTeX citations (DOI: 10.5281/zenodo.18133088).</li>
          </ul>
        </div>
      ),
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md" onClick={onClose} />

      {/* Modal Container */}
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="p-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <h2 className="font-extrabold text-base text-white">Interactive User Guide</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Bar */}
        <div className="px-6 py-3 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between">
          <span className="text-xs font-bold text-amber-400">
            Step {currentStep + 1} of {steps.length}
          </span>
          <div className="flex gap-1.5">
            {steps.map((_, idx) => (
              <span
                key={idx}
                onClick={() => setCurrentStep(idx)}
                className={`h-2 rounded-full cursor-pointer transition-all ${
                  idx === currentStep ? 'w-6 bg-amber-400' : 'w-2 bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step Body */}
        <div className="p-6 flex-1 overflow-y-auto space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-slate-950 border border-slate-800">
              {steps[currentStep].icon}
            </div>
            <h3 className="font-extrabold text-base text-white">{steps[currentStep].title}</h3>
          </div>

          <div className="pt-2">{steps[currentStep].content}</div>
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={() => setCurrentStep((prev) => Math.max(0, prev - 1))}
            disabled={currentStep === 0}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-200 flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          {currentStep === 0 && (
            <button
              onClick={() => {
                onTrySampleCode();
                onClose();
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" /> Try Sample Code Now
            </button>
          )}

          {currentStep < steps.length - 1 ? (
            <button
              onClick={() => setCurrentStep((prev) => Math.min(steps.length - 1, prev + 1))}
              className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1"
            >
              Got It! Start Mapping
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
