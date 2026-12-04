import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  BookOpen,
  Compass,
  FileText,
  Sliders,
  Table,
  Award,
  Terminal,
  Crosshair,
  Ruler,
  Mountain,
  Pencil,
  ZoomIn,
  Download,
  Search,
  Sparkles,
  Minimize2,
  Maximize2,
  ChevronRight,
  ChevronLeft,
  Layers,
  Grid,
  MapPin,
  Move,
  CheckCircle2,
  ExternalLink,
  CircleDot,
  Waypoints,
  Pentagon,
  Printer,
  MousePointer,
  HelpCircle,
  FileSpreadsheet,
  Copy,
  Check,
  Monitor,
  Smartphone,
  ArrowUpRight,
  Pin,
  Layout,
  Play,
  RotateCcw,
  GripHorizontal,
  DraftingCompass,
} from 'lucide-react';
import { SAMPLE_GHANA_GRID_CSV } from '../data/sampleDatasets';
import { useDraggable } from '../utils/useDraggable';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTrySampleCode: () => void;
  onOpenCadastralPlan?: (paperSize?: any, scaleRatio?: number, tab?: 'preview' | 'details' | 'grid' | 'table' | 'roads') => void;
  onSwitchToCad?: () => void;
  onSwitchToGis?: () => void;
  onOpenCoordTool?: () => void;
  onOpenCSVImport?: () => void;
  onOpenSitePlanEntry?: () => void;
  initialTopicId?: string;
}

export type GuideCategory = 'workflow' | 'all' | 'cadastral' | 'cad' | 'cogo' | 'gis' | 'data';

export type GuideDisplayMode = 'popup' | 'modal' | 'minimized';

export interface GuideStep {
  id: string;
  category: GuideCategory;
  categoryLabel: string;
  stageNumber?: number;
  totalStages?: number;
  title: string;
  icon: React.ReactNode;
  summary: string;
  content: React.ReactNode;
  actionButton?: {
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  };
}

export const UserGuideModal: React.FC<UserGuideModalProps> = ({
  isOpen,
  onClose,
  onTrySampleCode,
  onOpenCadastralPlan,
  onSwitchToCad,
  onSwitchToGis,
  onOpenCoordTool,
  onOpenCSVImport,
  onOpenSitePlanEntry,
  initialTopicId,
}) => {
  // Display mode: 'modal' (full tutorial dialog - greets user on first launch), 'popup' (floating walkthrough window), 'minimized' (corner pill)
  const [displayMode, setDisplayModeState] = useState<GuideDisplayMode>(() => {
    try {
      const saved = localStorage.getItem('mapforge_guide_display_mode');
      if (saved === 'popup' || saved === 'modal' || saved === 'minimized') {
        return saved;
      }
      return 'modal';
    } catch {
      return 'modal';
    }
  });

  const setDisplayMode = (mode: GuideDisplayMode) => {
    setDisplayModeState(mode);
    try {
      localStorage.setItem('mapforge_guide_display_mode', mode);
    } catch {
      // ignore
    }
  };

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<GuideCategory>('workflow');
  const [copiedSample, setCopiedSample] = useState(false);
  const [desktopDockPosition, setDesktopDockPosition] = useState<'bottom-right' | 'top-right' | 'bottom-left' | 'top-left'>('bottom-right');
  const [isMobileCollapsed, setIsMobileCollapsed] = useState(false);

  // Responsive mobile screen state and mobile tab navigation
  const [isMobileScreen, setIsMobileScreen] = useState<boolean>(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [mobileTab, setMobileTab] = useState<'topics' | 'content'>('topics');

  useEffect(() => {
    const handleResize = () => {
      setIsMobileScreen(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Startup Greeting & "Do not show again" preference (v3.3.0)
  const [doNotShowAgain, setDoNotShowAgain] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mapforge_hide_guide_on_startup') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleDoNotShowAgain = (checked: boolean) => {
    setDoNotShowAgain(checked);
    try {
      if (checked) {
        localStorage.setItem('mapforge_hide_guide_on_startup', 'true');
      } else {
        localStorage.removeItem('mapforge_hide_guide_on_startup');
      }
    } catch {
      // ignore
    }
  };

  // Movable Position Hooks (v3.1.9) - Lift & Position anywhere on screen
  const popupDrag = useDraggable({
    storageKey: 'mapforge_guide_popup_pos_v319',
  });

  const modalDrag = useDraggable({
    storageKey: 'mapforge_guide_modal_pos_v319',
  });

  const sampleCsvData = `398265.77\t1285606.78\tSGGA 101/03/34
380331.76\t1294702.33\tSGGA G4250/24/1
380343.89\t1294800.95\tSGGA G4250/24/2
380273.25\t1294800.21\tSGGA G4250/24/3
380257.88\t1294703.70\tSGGA G4250/24/4
397904.20\t1285863.54\tSGGA 101 03 35`;

  const handleCopySample = () => {
    navigator.clipboard.writeText(sampleCsvData);
    setCopiedSample(true);
    setTimeout(() => setCopiedSample(false), 2500);
  };

  const steps: GuideStep[] = useMemo(
    () => [
      // ==========================================
      // SECTION 0: WELCOME & THE TWO USES OF THE APP (v3.3.0)
      // ==========================================
      {
        id: 'welcome-overview',
        category: 'workflow',
        categoryLabel: 'Welcome Overview (v3.3.6)',
        title: 'Welcome to MapForge: Understanding the 2 Uses of the App',
        icon: <Sparkles className="w-5 h-5 text-amber-400" />,
        summary: 'Primary: Statutory Lands Commission Site Plan Generator. Secondary: Web GIS & Cadastral Surveying CAD Studio.',
        content: (
          <div className="space-y-3.5 text-xs leading-relaxed text-slate-300">
            {/* README IDENTITY & HIERARCHY NOTICE */}
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                Official Platform Identity (README Specification):
              </div>
              <blockquote className="italic text-[11px] text-slate-200 border-l-2 border-amber-400 pl-2.5 py-0.5 leading-snug">
                &ldquo;The Professional Web GIS &amp; Cadastral Surveying CAD Studio — with Seamless Ghana Grid (EPSG:2136), Surveyor COGO Suite, Bowditch Traverse Adjustment, AutoCAD DXF Interoperability, Advanced CAD OSNAP Tools, and Statutory Lands Commission Site Plan Generator.&rdquo;
              </blockquote>
              <div className="text-[11px] text-amber-300 font-extrabold pt-1">
                ⚠️ <span className="underline decoration-amber-400 font-black">Statutory Lands Commission Site Plan Generator is the PRIMARY use</span> of this application. The Web GIS, CAD Studio, and COGO tools are secondary.
              </div>
            </div>

            {/* PRIMARY USE HERO CARD */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/20 via-amber-950/40 to-slate-950 border border-amber-500/60 space-y-2.5 shadow-lg shadow-amber-950/20">
              <div className="flex items-center gap-2 text-amber-300 font-extrabold text-sm">
                <FileSpreadsheet className="w-5 h-5 text-amber-400 shrink-0" />
                <span>1. PRIMARY USE: Statutory Lands Commission Site Plan Generator</span>
              </div>
              <p className="text-slate-200 text-[11.5px] leading-relaxed">
                The <strong className="text-amber-300">Statutory Lands Commission Site Plan Generator</strong> shows first upon opening the app. It is specifically engineered for licensed surveyors and geomatics engineers to produce statutory Ghanaian site plans adhering to Survey and Mapping Division (SMD) cartographic standards:
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
                <li><strong className="text-amber-200">Official Coordinate Format:</strong> Input survey points strictly in <span className="text-amber-300 font-mono font-bold">Northings, Eastings, Label</span> (Ghana National Grid EPSG:2136 survey feet).</li>
                <li><strong className="text-amber-200">Standard Paper Formats:</strong> A4 (1×1 grid cell), A3 (2×2 cells), A2 (3×3 cells), A1 (5×5 cells), and A0 (7×7 cells) with official 1,000 ft grid intervals.</li>
                <li><strong className="text-amber-200">Statutory 3-Column Footer:</strong> Column 1 (Licensed Surveyor Certificate), Column 2 (APPROVED SEAL stamping area), Column 3 (Regional Surveyor &amp; For Director of Surveys).</li>
                <li><strong className="text-amber-200">Diagram of Survey (Not to Scale):</strong> Radiating rays from Control Station to parcel corners with true Whole Circle Bearings and distances, plus closure check ray with double arrows (<code className="bg-slate-900 px-1 py-0.5 rounded text-amber-300">&lt;&lt;</code> / <code className="bg-slate-900 px-1 py-0.5 rounded text-amber-300">&gt;&gt;</code>).</li>
                <li><strong className="text-amber-200">Boundary Lines &amp; Inset Edging Ribbon:</strong> Connect corners with Normal solid, statutory Peg &amp; Dot, or Dashed lines in black, with parallel inward red offset ribbon.</li>
              </ul>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenSitePlanEntry) onOpenSitePlanEntry();
                    else if (onOpenCadastralPlan) onOpenCadastralPlan();
                    setDisplayMode('popup');
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-500/20 transition-all cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Launch Site Plan Generator Window (Primary)</span>
                </button>
              </div>
            </div>

            {/* SECONDARY USES CARD */}
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
              <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs">
                <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>2. SECONDARY USES: Professional Web GIS &amp; Cadastral Surveying CAD Studio</span>
              </div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                In addition to the primary site plan generator, MapForge includes comprehensive secondary tools:
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
                <li><strong className="text-cyan-200">Web GIS Map Mode:</strong> Satellite imagery basemaps, Ghana town search, building corner extraction, and Polygon Area live acreage HUD.</li>
                <li><strong className="text-cyan-200">Cadastral Studio CAD Mode:</strong> High-precision vector canvas with visual OSNAP snaps (Endpoints, Midpoints, Intersections), Polar Tracking, line trims, extends, and offsets.</li>
                <li><strong className="text-cyan-200">Surveyor COGO &amp; Traverse:</strong> Bowditch (Compass) Rule traverse closure adjustment, forward radiation, inverse bearing/distance, and road reservations.</li>
                <li><strong className="text-cyan-200">AutoCAD Interoperability:</strong> Bidirectional ASCII DXF and native binary DWG export with layer selection and clean Zoom-to-Fit.</li>
              </ul>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (onSwitchToGis) onSwitchToGis();
                    setDisplayMode('popup');
                  }}
                  className="py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Open GIS Map</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onSwitchToCad) onSwitchToCad();
                    setDisplayMode('popup');
                  }}
                  className="py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <DraftingCompass className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Open CAD Studio</span>
                </button>
              </div>
            </div>
          </div>
        ),
        actionButton: {
          label: 'Launch Site Plan Generator',
          icon: <FileSpreadsheet className="w-3.5 h-3.5" />,
          onClick: () => {
            if (onOpenSitePlanEntry) {
              onOpenSitePlanEntry();
            } else if (onOpenCadastralPlan) {
              onOpenCadastralPlan();
            }
            setDisplayMode('popup');
          },
        },
      },
      // ==========================================
      // SECTION 1: CADASTRAL CSV PLAN PREPARATION WORKFLOW (7 STAGES)
      // ==========================================
      {
        id: 'csv-stage-1',
        category: 'workflow',
        categoryLabel: 'Workflow Stage 1/7',
        stageNumber: 1,
        totalStages: 7,
        title: 'Stage 1: CSV Import (Top-Left Menu & Format)',
        icon: <FileSpreadsheet className="w-5 h-5 text-emerald-400" />,
        summary: 'Click CSV to Map in the top-left menu. Import Northing, Easting, Label format (no headers).',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 space-y-2">
              <div className="text-emerald-300 font-bold flex items-center gap-1.5 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Step 1: Open CSV Import in Top-Left Menu</span>
              </div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                Click on <strong className="text-emerald-300">CSV to Map</strong> in the top-left dropdown menu (or click the button below). This opens the survey coordinate processing panel.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-amber-400 font-bold text-xs flex items-center justify-between">
                <span>Statutory Survey Data Format:</span>
                <span className="text-[10px] font-mono text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded border border-amber-500/40">
                  WITHOUT Column Headings
                </span>
              </div>
              <p className="text-slate-300 text-[11px]">
                Enter CSV data with three columns separated by tabs or commas:
                <br />
                <code className="text-amber-300 font-mono font-bold">northings, eastings, label</code> (or beacon name).
              </p>

              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[11px] space-y-1 text-slate-200">
                <div className="text-red-400 font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-400"></span>
                  <strong>1st Row:</strong> Reference Control Point (Base station / survey origin)
                </div>
                <div className="text-pink-300 font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-pink-400"></span>
                  <strong>In Between Rows:</strong> Plot Corners (Boundary beacons in perimeter sequence)
                </div>
                <div className="text-purple-400 font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-purple-400"></span>
                  <strong>Last Row:</strong> Closure Point (Closing back onto control or station)
                </div>
              </div>

              {/* Sample Data Box */}
              <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-400">Sample Ghana Grid (EPSG:2136):</span>
                <button
                  onClick={handleCopySample}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer border border-slate-700"
                >
                  {copiedSample ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedSample ? 'Copied!' : 'Copy Sample CSV'}</span>
                </button>
              </div>
            </div>
          </div>
        ),
        actionButton: onOpenCSVImport
          ? {
              label: 'Open CSV to Map (Top-Left Menu)',
              icon: <FileSpreadsheet className="w-3.5 h-3.5" />,
              onClick: () => {
                onOpenCSVImport();
                setDisplayMode('popup');
              },
            }
          : undefined,
      },
      {
        id: 'csv-stage-2',
        category: 'workflow',
        categoryLabel: 'Workflow Stage 2/7',
        stageNumber: 2,
        totalStages: 7,
        title: 'Stage 2: Point Role and Boundary Setup',
        icon: <Sliders className="w-5 h-5 text-amber-400" />,
        summary: 'Configure Control Point (Base Station), Closure Point, and Corner Beacons in the CSV form.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 space-y-1.5">
              <div className="text-amber-300 font-bold flex items-center gap-1.5 text-xs">
                <Sliders className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Step 2: Assign Survey Roles & Connect Boundary</span>
              </div>
              <p className="text-slate-300 text-[11px]">
                Directly below the raw coordinates textarea, the <strong className="text-amber-300">Point Role & Boundary Setup</strong> card organizes your survey structure automatically:
              </p>
            </div>

            <div className="space-y-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2.5">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-red-500/20 text-red-300 border border-red-500/40 shrink-0 mt-0.5">
                  CONTROL
                </span>
                <div>
                  <strong className="text-slate-100">Control Point (Base Station):</strong>
                  <p className="text-slate-400 text-[10px] mt-0.5">
                    Automatically assigned to <strong>Row 1</strong>. This establishes the statutory dashed tie line from the geodetic pillar to Corner #1.
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2.5">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40 shrink-0 mt-0.5">
                  CLOSURE
                </span>
                <div>
                  <strong className="text-slate-100">Closure Control Point:</strong>
                  <p className="text-slate-400 text-[10px] mt-0.5">
                    Automatically assigned to the <strong>Last Row</strong>. It ensures closed survey verification while being cleanly omitted from the boundary schedule table to prevent duplicate beacon records.
                  </p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2.5">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-pink-500/20 text-pink-300 border border-pink-500/40 shrink-0 mt-0.5">
                  CORNERS
                </span>
                <div>
                  <strong className="text-slate-100">Plot Corners & Boundary Connection:</strong>
                  <p className="text-slate-400 text-[10px] mt-0.5">
                    Middle rows are checked as active boundary corners. Keep Boundary Connection set to <strong className="text-pink-300">"Closed Polygon"</strong> for legal cadastral site plans.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ),
        actionButton: onOpenCSVImport
          ? {
              label: 'Go to Point Role & Boundary Setup',
              icon: <Sliders className="w-3.5 h-3.5" />,
              onClick: () => {
                onOpenCSVImport();
                setDisplayMode('popup');
              },
            }
          : undefined,
      },
      {
        id: 'csv-stage-3',
        category: 'workflow',
        categoryLabel: 'Workflow Stage 3/7',
        stageNumber: 3,
        totalStages: 7,
        title: 'Stage 3: Select Paper Size & Statutory Scale',
        icon: <FileText className="w-5 h-5 text-pink-400" />,
        summary: 'Choose target sheet size (A4–A0) with proportional multi-grid scaling, then click Generate & Open Plan.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <div className="p-3 rounded-xl bg-pink-950/40 border border-pink-500/40 space-y-1.5">
              <div className="text-pink-300 font-bold flex items-center gap-1.5 text-xs">
                <FileText className="w-4 h-4 text-pink-400 shrink-0" />
                <span>Step 3: Choose Cadastral Paper Canvas & Scale</span>
              </div>
              <p className="text-slate-300 text-[11px]">
                In the <strong className="text-pink-300">Target Cadastral Paper Size</strong> section right below the corner checklist, select your official sheet canvas:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 font-mono text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-amber-300 font-bold">A4 Canvas</div>
                <div className="text-slate-400 text-[10px]">1×1 Grid (4 corner ticks)</div>
                <div className="text-[9px] text-slate-500 font-sans mt-1">Residential single plots</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-amber-300 font-bold">A3 Canvas</div>
                <div className="text-slate-400 text-[10px]">2×2 Grid (9 grid ticks)</div>
                <div className="text-[9px] text-slate-500 font-sans mt-1">Subdivisions & commercial</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-amber-300 font-bold">A2 Canvas</div>
                <div className="text-slate-400 text-[10px]">3×3 Grid (16 grid ticks)</div>
                <div className="text-[9px] text-slate-500 font-sans mt-1">Medium residential estates</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-amber-300 font-bold">A1 Canvas</div>
                <div className="text-slate-400 text-[10px]">5×5 Grid (36 grid ticks)</div>
                <div className="text-[9px] text-slate-500 font-sans mt-1">Large concessions & layouts</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 col-span-2 sm:col-span-2">
                <div className="text-amber-300 font-bold">A0 Canvas</div>
                <div className="text-slate-400 text-[10px]">7×7 Grid (64 grid ticks)</div>
                <div className="text-[9px] text-slate-500 font-sans mt-1">Master regional & township survey plans</div>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
              <strong className="text-amber-300 text-[11px]">Generate & Open Plan:</strong>
              <p className="text-slate-400 text-[11px]">
                Click <strong className="text-white">"Generate & Open Plan"</strong> at the bottom of the CSV panel. MapForge computes your polygon perimeter, calculates Whole Circle Bearings, and immediately launches the official Cadastral Plan Studio!
              </p>
            </div>
          </div>
        ),
        actionButton: onOpenCadastralPlan
          ? {
              label: 'Open Cadastral Plan Sheet',
              icon: <ArrowUpRight className="w-3.5 h-3.5" />,
              onClick: () => {
                onOpenCadastralPlan('A4', 2500, 'preview');
                setDisplayMode('popup');
              },
            }
          : undefined,
      },
      {
        id: 'csv-stage-4',
        category: 'workflow',
        categoryLabel: 'Workflow Stage 4/7',
        stageNumber: 4,
        totalStages: 7,
        title: 'Stage 4: Titles & Info',
        icon: <Award className="w-5 h-5 text-yellow-400" />,
        summary: 'Enter administrative metadata: Plan Title, Applicant/Owner, Locality, District, and Licensed Surveyor.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <div className="p-3 rounded-xl bg-yellow-950/40 border border-yellow-500/40 space-y-1.5">
              <div className="text-yellow-300 font-bold flex items-center gap-1.5 text-xs">
                <Award className="w-4 h-4 text-yellow-400 shrink-0" />
                <span>Step 4: Statutory Metadata & Institutional Attestation</span>
              </div>
              <p className="text-slate-300 text-[11px]">
                Inside Cadastral Plan Studio, click on the <strong className="text-yellow-300">Titles & Info</strong> tab on the top navigation bar to edit the official administrative block:
              </p>
            </div>

            <ul className="list-disc pl-4 space-y-1.5 text-slate-300 text-[11px]">
              <li>
                <strong className="text-slate-100">Plan Title:</strong> Official headline (e.g. <em>"PLAN OF LAND SITUATE AT ADENTA, ACCRA"</em>).
              </li>
              <li>
                <strong className="text-slate-100">Applicant / Owner:</strong> Full legal name of client or stool family.
              </li>
              <li>
                <strong className="text-slate-100">Locality, District & Region:</strong> Specific site locality, administrative municipal district, and Ghana region (e.g., Greater Accra, Ashanti, Western).
              </li>
              <li>
                <strong className="text-slate-100">Licensed Surveyor Details:</strong> Official surveyor name, professional license number, and survey date.
              </li>
              <li>
                <strong className="text-slate-100">Lands Commission Director:</strong> Regional Director of Survey approval details.
              </li>
            </ul>

            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[10px] text-slate-400">
              💡 <em>Tip: You can also double-click directly on any text on the plan canvas to edit inline in real-time!</em>
            </div>
          </div>
        ),
        actionButton: onOpenCadastralPlan
          ? {
              label: 'Open Titles & Info Tab',
              icon: <Award className="w-3.5 h-3.5" />,
              onClick: () => {
                onOpenCadastralPlan(undefined, undefined, 'details');
                setDisplayMode('popup');
              },
            }
          : undefined,
      },
      {
        id: 'csv-stage-5',
        category: 'workflow',
        categoryLabel: 'Workflow Stage 5/7',
        stageNumber: 5,
        totalStages: 7,
        title: 'Stage 5: Plan Table',
        icon: <Table className="w-5 h-5 text-blue-400" />,
        summary: 'Configure Whole Circle Bearing (WCB DMS/DM), distance decimals, and drag table positioning.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <div className="p-3 rounded-xl bg-blue-950/40 border border-blue-500/40 space-y-1.5">
              <div className="text-blue-300 font-bold flex items-center gap-1.5 text-xs">
                <Table className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Step 5: Boundary Schedule Table & Formatting</span>
              </div>
              <p className="text-slate-300 text-[11px]">
                Click on the <strong className="text-blue-300">Plan Table</strong> tab to adjust the statutory schedule of coordinates, bearings, and boundary distances:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <strong className="text-amber-300">Whole Circle Bearing (WCB):</strong>
                <p className="text-slate-400 text-[10px]">
                  Toggle between <code className="text-slate-200">DMS (DDD° MM' SS")</code> and <code className="text-slate-200">DM (DDD° MM')</code> statutory formats.
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <strong className="text-cyan-300">Distance Precision:</strong>
                <p className="text-slate-400 text-[10px]">
                  Set decimal precision (0, 1, 2, 3, or 4 decimals) and toggle dual Feet / Metres display.
                </p>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
              <strong className="text-emerald-300 text-[11px] flex items-center gap-1">
                <Move className="w-3.5 h-3.5 text-emerald-400" /> Movable Table on Sheet:
              </strong>
              <p className="text-slate-300 text-[11px]">
                On the plan canvas, simply <strong>click and drag the table</strong> to any clear corner of the sheet, or use the directional nudge pads to position it cleanly away from boundary lines.
              </p>
            </div>
          </div>
        ),
        actionButton: onOpenCadastralPlan
          ? {
              label: 'Open Plan Table Tab',
              icon: <Table className="w-3.5 h-3.5" />,
              onClick: () => {
                onOpenCadastralPlan(undefined, undefined, 'table');
                setDisplayMode('popup');
              },
            }
          : undefined,
      },
      {
        id: 'csv-stage-6',
        category: 'workflow',
        categoryLabel: 'Workflow Stage 6/7',
        stageNumber: 6,
        totalStages: 7,
        title: 'Stage 6: Grid Setup',
        icon: <Grid className="w-5 h-5 text-cyan-400" />,
        summary: 'Customize grid intervals (250–2,000 ft), custom start/end bounds, and leader line extensions.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/40 space-y-1.5">
              <div className="text-cyan-300 font-bold flex items-center gap-1.5 text-xs">
                <Grid className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Step 6: Grid Interval, Custom Bounds & Leader Lines</span>
              </div>
              <p className="text-slate-300 text-[11px]">
                Click on the <strong className="text-cyan-300">Grid Setup</strong> tab to configure the statutory coordinate grid and neatline annotations:
              </p>
            </div>

            <ul className="list-disc pl-4 space-y-1.5 text-slate-300 text-[11px]">
              <li>
                <strong className="text-slate-100">Grid Interval:</strong> Select statutory spacing (<strong>250 ft</strong>, <strong>500 ft</strong>, <strong>1,000 ft</strong>, or <strong>2,000 ft</strong>) to fit survey density.
              </li>
              <li>
                <strong className="text-slate-100">Auto-Center vs Custom Bounds:</strong> Click "Auto-Center on Boundary" for 1-click statutory centering, or override starting/ending Eastings and Northings to align with cadastral map sheets.
              </li>
              <li>
                <strong className="text-slate-100">Movable Labels with Dynamic Leader Lines:</strong> Drag Easting and Northing coordinate annotations along the neatline; dynamic cyan dashed leader lines automatically anchor them to their grid ticks.
              </li>
              <li>
                <strong className="text-slate-100">Tick Line Extensions:</strong> Extend internal grid tick lines across neatlines for high legibility.
              </li>
            </ul>
          </div>
        ),
        actionButton: onOpenCadastralPlan
          ? {
              label: 'Open Grid Setup Tab',
              icon: <Grid className="w-3.5 h-3.5" />,
              onClick: () => {
                onOpenCadastralPlan(undefined, undefined, 'grid');
                setDisplayMode('popup');
              },
            }
          : undefined,
      },
      {
        id: 'csv-stage-7',
        category: 'workflow',
        categoryLabel: 'Workflow Stage 7/7',
        stageNumber: 7,
        totalStages: 7,
        title: 'Stage 7: Plan Sheet (Preview, Print & Export)',
        icon: <Printer className="w-5 h-5 text-emerald-400" />,
        summary: 'Final inspection: drag True North arrow, check Approved Seal stamping box, print or export PNG.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 space-y-1.5">
              <div className="text-emerald-300 font-bold flex items-center gap-1.5 text-xs">
                <Printer className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Step 7: Final Sheet Review & Official Printing</span>
              </div>
              <p className="text-slate-300 text-[11px]">
                Click on the <strong className="text-emerald-300">Plan Sheet</strong> tab to preview the finalized site plan before institutional printing:
              </p>
            </div>

            <div className="space-y-2 text-[11px]">
              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">⭐ <strong>True North Arrow:</strong></span>
                <span className="text-amber-400">Click & drag star to clear space</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">🏛️ <strong>Approved Seal Box:</strong></span>
                <span className="text-emerald-400">Clean box for official physical stamp</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">✍️ <strong>Surveyor Declaration:</strong></span>
                <span className="text-slate-400">Statutory Lands Commission certificate</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
              <div>
                <strong className="text-white text-xs">Ready for Submission:</strong>
                <p className="text-slate-400 text-[10px]">100% scale print CSS, vector PDF & high-res PNG export.</p>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold text-xs">
                  A4–A0 Approved
                </span>
              </div>
            </div>
          </div>
        ),
        actionButton: onOpenCadastralPlan
          ? {
              label: 'View Plan Sheet Preview',
              icon: <Printer className="w-3.5 h-3.5" />,
              onClick: () => {
                onOpenCadastralPlan(undefined, undefined, 'preview');
                setDisplayMode('popup');
              },
            }
          : undefined,
      },

      // ==========================================
      // SECTION 2: OTHER COMPLETE MAPFORGE FEATURES (8 TO 21)
      // ==========================================
      {
        id: 'workspaces',
        category: 'gis',
        categoryLabel: 'Workspaces',
        title: '8. Dual Workspace Modes (GIS vs Cadastral Studio)',
        icon: <Compass className="w-5 h-5 text-amber-400" />,
        summary: 'Toggle seamlessly between real-world satellite mapping and statutory CAD drafting.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              MapForge provides an optimized dual-engine spatial drafting suite with an instant <strong className="text-amber-300">Workspace Switcher</strong> right in the top navigation header:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="text-emerald-400 font-bold flex items-center gap-1.5">
                  <span>🌍 Web GIS Mode</span>
                </div>
                <p className="text-slate-400 font-sans text-[11px]">
                  High-resolution Leaflet satellite imagery, street overlays, live GPS cursor tracker, and spatial boundary measurements.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="text-pink-400 font-bold flex items-center gap-1.5">
                  <span>📐 Cadastral Studio (CAD)</span>
                </div>
                <p className="text-slate-400 font-sans text-[11px]">
                  Statutory engineering CAD canvas with infinite coordinate grid, object snaps (OSNAP), command line terminal, and boundary schedules.
                </p>
              </div>
            </div>
          </div>
        ),
        actionButton: onSwitchToCad
          ? {
              label: 'Switch to Cadastral Studio',
              icon: <Compass className="w-3.5 h-3.5" />,
              onClick: () => {
                onSwitchToCad();
                setDisplayMode('popup');
              },
            }
          : undefined,
      },
      {
        id: 'cadastral-generator',
        category: 'cadastral',
        categoryLabel: 'Cadastral Plan',
        title: '9. Official Lands Commission Cadastral Plan (A4–A0 Standard)',
        icon: <FileText className="w-5 h-5 text-pink-400" />,
        summary: 'Produce statutory site plans complying with Ghana Lands Commission regulations.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Generate print-ready, statutory cadastral site plans compliant with Survey Act regulations:
            </p>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1 font-mono text-[11px]">
              <div className="text-amber-300 font-bold">Proportional Multi-Grid Canvas:</div>
              <ul className="list-disc pl-4 space-y-0.5 text-slate-300 font-sans text-[11px]">
                <li><strong>A4 Sheet:</strong> 1×1 grid cell (4 corner neatline ticks).</li>
                <li><strong>A3 Sheet:</strong> 2×2 grid cells (9 coordinate grid ticks).</li>
                <li><strong>A2 Sheet:</strong> 3×3 grid cells (16 coordinate grid ticks).</li>
                <li><strong>A1 Sheet:</strong> 5×5 grid cells (36 coordinate grid ticks).</li>
                <li><strong>A0 Sheet:</strong> 7×7 grid cells (64 coordinate grid ticks).</li>
              </ul>
            </div>
          </div>
        ),
        actionButton: onOpenCadastralPlan
          ? {
              label: 'Open Cadastral Site Plan',
              icon: <FileText className="w-3.5 h-3.5" />,
              onClick: () => {
                onOpenCadastralPlan();
                setDisplayMode('popup');
              },
            }
          : undefined,
      },
      {
        id: 'movable-coords-leaders',
        category: 'cadastral',
        categoryLabel: 'Cadastral Plan',
        title: '10. Movable Grid Coordinate Labels & Line Extensions',
        icon: <Move className="w-5 h-5 text-cyan-400" />,
        summary: 'Drag Easting and Northing coordinate annotations, dynamic leader lines, and neatline tick line stretching.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Prevent overlapping text on dense cadastral plans with dynamic draggable coordinate labels:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong className="text-cyan-300">Interactive Dragging:</strong> Hover over any Easting or Northing coordinate on the neatline, click and drag.</li>
              <li><strong className="text-amber-300">Dynamic Cyan Leader Lines:</strong> Moving a label generates a high-contrast cyan dashed leader line anchoring it back to its statutory neatline tick.</li>
              <li><strong className="text-emerald-300">Neatline Tick Line Extension:</strong> In the Grid Setup tab, extend tick lines outward or inward.</li>
            </ul>
          </div>
        ),
      },
      {
        id: 'custom-grid-bounds',
        category: 'cadastral',
        categoryLabel: 'Cadastral Plan (v3.3.6)',
        title: '11. 500 ft Centralization, Truncated Index Lines & Border-Trimmed Grid Styles (v3.3.6)',
        icon: <Grid className="w-5 h-5 text-amber-400" />,
        summary: '500 ft centralization rounding, truncated index lines never crossing the plot, border-trimmed vs edge-ticks styles, and A4–A0 scaling.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Lands Commission compliant Ghana National Grid framing and presentation inside the <strong className="text-amber-300">Grid Setup</strong> tab:
            </p>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[11px]">
              <ul className="list-disc pl-4 space-y-1.5 text-slate-300 font-sans text-[11px]">
                <li><strong className="text-amber-300">500 ft Centralization Rounding (v3.3.6):</strong> When a parcel is not centered within four <span className="text-white">1,000 ft</span> grid lines, auto-centering snaps grid bounds to fixed <span className="text-amber-300 font-semibold">500 ft multiples</span> (e.g. <code className="bg-slate-900 px-1 py-0.5 rounded text-amber-200">901500–902500 E</code>, <code className="bg-slate-900 px-1 py-0.5 rounded text-amber-200">218500–219500 N</code>).</li>
                <li><strong className="text-emerald-400">Truncated 500 ft / Index Grid Lines (Never Cross Plot):</strong> Captures intermediate <span className="text-white">1,000 ft</span> index grid lines &amp; values (e.g. <code className="bg-slate-900 px-1 py-0.5 rounded text-emerald-300">902000 E</code>, <code className="bg-slate-900 px-1 py-0.5 rounded text-emerald-300">219000 N</code>) as perimeter stubs clamped outside plot extents with <span className="text-white">Auto</span>, <span className="text-white">Always Show</span>, or <span className="text-white">Off</span> modes.</li>
                <li><strong className="text-cyan-300">Switchable Grid Line Styles (v3.3.6):</strong> Toggle between <span className="text-emerald-300 font-semibold">Full-to-Border Trimmed</span> (Lands Commission recommended: lines run to sheet borders and trim cleanly around <code className="bg-slate-900 px-1 py-0.5 rounded">E / N</code> text) and classic <span className="text-white font-semibold">Edge Ticks (Stop at Text)</span>.</li>
                <li><strong className="text-purple-300">Auto A4–A0 Layout Scaling:</strong> A4 (<span className="text-white">2,253 × 1,534 ft</span>) scales automatically across A3 (<span className="text-white">2×</span>), A2 (<span className="text-white">3×</span>), A1 (<span className="text-white">5×</span>), and A0 (<span className="text-white">7×</span>) based on grid intervals and orientation, while customizable in Settings.</li>
              </ul>
            </div>
          </div>
        ),
      },
      {
        id: 'movable-table-wcb',
        category: 'cadastral',
        categoryLabel: 'Cadastral Plan (v3.3.6)',
        title: '12. Plan Data Table Formatting, 8-Way Resizing & Control Row 1 (v3.3.6)',
        icon: <Table className="w-5 h-5 text-blue-400" />,
        summary: '8-way interactive resizing, 960 ft auto-wrapping columns (20 ft grid inset), Control Point on Row 1, clean PNGs, and text height 10.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Flexible schedule of boundary coordinates, bearings, and parcel distances adhering to statutory precision standards (v3.3.6):
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong className="text-emerald-300">Control Point Always on Row 1 (v3.3.6):</strong> Selecting a CSV point as Control Point automatically places <span className="text-white font-semibold">Control Point → First Corner</span> on Row 1 of the Plan Data Table.</li>
              <li><strong className="text-cyan-300">8-Way Resizing, Auto-Wrap &amp; Clean PNGs (v3.3.6):</strong> Drag to move up/down/left/right or pull any of 8 corner/edge handles; table text auto-wraps within fixed column widths. Selection chrome hides automatically (<code className="bg-slate-900 px-1 py-0.5 rounded">.no-print</code>) so PNG exports contain zero blue edge marks.</li>
              <li><strong className="text-amber-300">960 ft DXF Width &amp; Text Height Selector:</strong> DXF exports constrain the table to <span className="text-white font-semibold">960 ft</span> (<span className="text-white">20 ft</span> inset from grid lines inside a <span className="text-white">1,000 ft</span> grid) with auto text wrapping and configurable DXF text height defaulting to <span className="text-emerald-400 font-bold">10</span>.</li>
              <li><strong className="text-blue-300">Default Bearing &amp; Distance Formats:</strong> Whole Circle Bearing defaults to <code className="text-cyan-300 font-bold bg-slate-900 px-1 py-0.5 rounded">056°01&apos;</code> (with DM-decimals &amp; DMS options) and distances default to <span className="text-white">1</span> decimal place (0–4 dp configurable).</li>
            </ul>
          </div>
        ),
      },
      {
        id: 'movable-north-inline-text',
        category: 'cadastral',
        categoryLabel: 'Cadastral Plan (v3.3.6)',
        title: '13. True North Arrow, Meridian Text & CORS Footnote (v3.3.6)',
        icon: <Move className="w-5 h-5 text-purple-400" />,
        summary: 'Standard 3-line "Bearings referred to / Meridian 1° West / National Grid" caption, non-overlapping placement, and CORS footnote.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Standard cadastral orientation and statutory drafting notices (v3.3.6):
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong className="text-emerald-300">Standard Meridian Caption (v3.3.6):</strong> Defaults to <code className="text-emerald-300 font-bold bg-slate-900 px-1 py-0.5 rounded">Bearings referred to / Meridian 1° West / National Grid</code> with a multi-line editor in Titles &amp; Info.</li>
              <li><strong className="text-purple-300">North Arrow Placement:</strong> Centered horizontally in the left margin gap (<span className="text-purple-300 font-bold">118 ft</span> on A4) and positioned clear of intermediate <code className="bg-slate-900 px-1 py-0.5 rounded">N</code> grid labels in Border-Trimmed mode across canvas and CAD exports.</li>
              <li><strong className="text-amber-300">Statutory CORS Footnote:</strong> Displays <code className="text-amber-300 font-bold bg-slate-900 px-1 py-0.5 rounded">NB: COORDINATES ARE BASED ON NEW CORS</code> directly above the surveyor certification footer on sheet and CAD exports.</li>
              <li><strong className="text-cyan-300">Diagram of Survey Notice &amp; Inline Edit:</strong> Always includes <code className="text-cyan-300 font-bold bg-slate-900 px-1 py-0.5 rounded">NOT DRAWN TO SCALE</code> on the Diagram border; double-click any text on the sheet to edit inline.</li>
            </ul>
          </div>
        ),
      },
      {
        id: 'adjustable-footer-seal-box',
        category: 'cadastral',
        categoryLabel: 'Cadastral Plan',
        title: '14. Adjustable Footer Columns & Approved Seal Box',
        icon: <Award className="w-5 h-5 text-emerald-400" />,
        summary: 'Drag column dividers to balance footer widths, and dedicated clean box reserved for physical institutional stamping.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              The statutory footer follows the official Survey Department 3-column layout:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong className="text-slate-100">Column 1 (Surveyor Certification):</strong> Statutory declaration by the Licensed Surveyor.</li>
              <li><strong className="text-slate-100">Column 2 (Lands Commission Endorsement):</strong> Regional Director of Survey approval block.</li>
              <li><strong className="text-emerald-300">Column 3 (Approved Seal Stamping Box):</strong> Clean, dedicated box reserved strictly for physical institutional stamping.</li>
              <li><strong className="text-amber-300">Draggable Column Dividers:</strong> Hover over footer dividers and drag to resize column proportions.</li>
            </ul>
          </div>
        ),
      },
      {
        id: 'cadastral-inquiry-terminal',
        category: 'cadastral',
        categoryLabel: 'Cadastral Plan',
        title: '15. Cadastral Plan Inquiry Terminal',
        icon: <Terminal className="w-5 h-5 text-yellow-400" />,
        summary: 'Measure line bearings, forward/back bearings, point coordinates, and multi-unit area verifications.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Built-in spatial calculator on the cadastral plan sheet:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong className="text-yellow-300">Bearing & Distance Probe:</strong> Click any two beacons to verify forward bearing, back bearing, and distance.</li>
              <li><strong className="text-blue-300">Multi-Unit Acreage Verifications:</strong> Computes area in Acres, Hectares, Sq Metres, and Sq Feet.</li>
              <li><strong className="text-cyan-300">Coordinate Inspector:</strong> Click any vertex to view its exact Ghana Grid Easting/Northing and WGS84 Lat/Lon.</li>
            </ul>
          </div>
        ),
      },
      {
        id: 'road-reservation-tool',
        category: 'cadastral',
        categoryLabel: 'Cadastral Plan (v3.2.2)',
        title: '16. Road Reservation & Right-of-Way Tool (v3.2.2)',
        icon: <Waypoints className="w-5 h-5 text-amber-400" />,
        summary: 'Lands Commission compliant road corridors: transparent fill, line & space drafting, proposed vs. urban road labels, continuous corner extensions, and DXF export.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 space-y-1.5">
              <div className="text-amber-300 font-bold flex items-center gap-1.5 text-xs">
                <Waypoints className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Road Reservation System — Lands Commission Statutory Standard (v3.2.2)</span>
              </div>
              <p className="text-slate-300 text-[11px]">
                In <strong className="text-amber-300">v3.2.2</strong>, road reservations strictly adhere to the Survey & Mapping Division (SMD) and Lands Commission cartographic guidelines:
              </p>
            </div>

            <ul className="list-disc pl-4 space-y-1.5 text-slate-300 text-[11px]">
              <li>
                <strong className="text-amber-400">Transparent Corridor (No Color Fill):</strong> Roads are rendered with no color fill. The Lands Commission requires a clean statutory line and open space between the plot boundary and the parallel road line.
              </li>
              <li>
                <strong className="text-cyan-400">Strict Lands Commission Labeling:</strong>
                <ul className="list-circle pl-4 mt-1 space-y-1 text-[10.5px]">
                  <li>
                    <strong className="text-emerald-300">Proposed Road:</strong> Displays <em>no text label</em> at all on the plan. Eliminates unsolicited generic labels like &ldquo;ACCESS ROAD - 50 feet road&rdquo;.
                  </li>
                  <li>
                    <strong className="text-blue-300">Urban Road:</strong> Displays only the surveyor&apos;s custom entered road name (e.g. &ldquo;RING ROAD CENTRAL&rdquo;).
                  </li>
                  <li>
                    <strong className="text-rose-300">Update & Delete Controls:</strong> Easily edit or delete the road label at any time with the dedicated &ldquo;Delete Label&rdquo; button.
                  </li>
                </ul>
              </li>
              <li>
                <strong className="text-purple-400">Road Continuity & Corner Extensions:</strong>
                <ul className="list-circle pl-4 mt-1 space-y-1 text-[10.5px]">
                  <li>
                    <strong className="text-slate-200">Ends at Plot Boundary (0 ft):</strong> The road line terminates flush with the parcel corner beacons.
                  </li>
                  <li>
                    <strong className="text-purple-300">Continuous Road:</strong> Extend the road ends past the corner beacons by any specified distance (e.g. 30 ft, 50 ft, 100 ft) to clearly demonstrate that it is an ongoing public thoroughfare. Supports asymmetric start/end extensions.
                  </li>
                </ul>
              </li>
              <li>
                <strong className="text-indigo-400">Inner vs. Outer Offsets:</strong> Toggle between <em className="text-cyan-200 font-semibold">Inner (Right-of-Way)</em> which is deducted from deeded title acreage, and <em className="text-emerald-200 font-semibold">Outer (Adjacent Frontage)</em> for public road frontage representation.
              </li>
              <li>
                <strong className="text-yellow-400">Live Area Breakdown:</strong> Instant calculation of Gross Area, Road Area (Inner vs Outer), and Net Deeded Area, seamlessly updated on the Cadastral Plan title header.
              </li>
              <li>
                <strong className="text-pink-400">AutoCAD DXF Export:</strong> Exported directly to a dedicated <span className="font-mono text-amber-300 font-bold">ROADS</span> layer with continuous extended parallel lines, optional centerlines, and upright text labels.
              </li>
            </ul>
          </div>
        ),
        actionButton: onOpenCadastralPlan
          ? {
              label: 'Open Roads Tab',
              icon: <Waypoints className="w-3.5 h-3.5" />,
              onClick: () => {
                onOpenCadastralPlan(undefined, undefined, 'roads');
                setDisplayMode('popup');
              },
            }
          : undefined,
      },
      {
        id: 'cad-canvas-osnap',
        category: 'cad',
        categoryLabel: 'CAD Studio',
        title: '17. Cadastral Studio CAD Canvas & OSNAP Snapping',
        icon: <Crosshair className="w-5 h-5 text-pink-400" />,
        summary: 'Full vector CAD drafting canvas, object snaps (Endpoint, Midpoint, Intersection, Grid, Freehand).',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Statutory vector drafting canvas engineered specifically for cadastral surveyors:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong className="text-pink-300">Engineering Vector Canvas:</strong> Infinite pan and zoom with precise millimeter/foot grid coordinates.</li>
              <li><strong className="text-cyan-300">OSNAP (Object Snapping):</strong> Snap to Beacon Endpoints, Line Midpoints, Grid Intersections, and Centers.</li>
              <li><strong className="text-amber-300">Command Line Terminal:</strong> Type standard AutoCAD commands like <code className="text-amber-300">LINE</code>, <code className="text-amber-300">POLYLINE</code>, <code className="text-amber-300">DIST</code>, <code className="text-amber-300">AREA</code>, <code className="text-amber-300">OFFSET</code>.</li>
            </ul>
          </div>
        ),
        actionButton: onSwitchToCad
          ? {
              label: 'Launch Cadastral Studio',
              icon: <Crosshair className="w-3.5 h-3.5" />,
              onClick: () => {
                onSwitchToCad();
                setDisplayMode('popup');
              },
            }
          : undefined,
      },
      {
        id: 'cogo-traverse',
        category: 'cogo',
        categoryLabel: 'COGO & Traverse',
        title: '18. Surveyor COGO & Bowditch Traverse Engine',
        icon: <Ruler className="w-5 h-5 text-amber-400" />,
        summary: 'Forward radiation, Bowditch compass rule adjustments, precision ratios, road setbacks, and parcel subdivision.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Rigorous survey geometry and traverse computations:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong className="text-amber-300">COGO Radiations:</strong> Compute new station coordinates by entering starting station, Whole Circle Bearing, and distance.</li>
              <li><strong className="text-emerald-300">Bowditch Adjustment:</strong> Balances closed traverses using the Compass Rule, with fractional misclosure ratios (e.g. 1:25,000).</li>
              <li><strong className="text-purple-300">Road Setbacks:</strong> Standard statutory 50 ft / 100 ft buffer offsets for trunk and feeder roads.</li>
              <li><strong className="text-cyan-300">Parcel Subdivisions:</strong> Divide land into equal acreage or percentage plots.</li>
            </ul>
          </div>
        ),
      },
      {
        id: 'dxf-elevation',
        category: 'cad',
        categoryLabel: 'CAD Studio',
        title: '19. AutoCAD DXF Interoperability & Elevation Profiles',
        icon: <Mountain className="w-5 h-5 text-emerald-400" />,
        summary: 'AutoCAD R12 ASCII DXF import/export with survey layers, plus topographic transect profiling.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Direct interoperability with AutoCAD, Civil 3D, QGIS, and ArcGIS:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong className="text-emerald-300">AutoCAD AC1015 DXF &amp; DWG Export (v3.3.6):</strong> Full <code className="bg-slate-900 px-1 py-0.5 rounded">MTEXT</code> support for headers, tables, footers, corner IDs, and grid coordinates, plus normalized <code className="bg-slate-900 px-1 py-0.5 rounded">_Layout</code> class handling and group <span className="text-white">330</span> table handles for clean AutoCAD import.</li>
              <li><strong className="text-cyan-300">Default Grid Export &amp; Style Switcher (v3.3.6):</strong> Ghana Grid Net Lines &amp; Crosshairs and Neatline Grid Coordinate Numbers are selected by default, with a toggle between <span className="text-emerald-300 font-semibold">Border-to-Border Trimmed</span> and <span className="text-white font-semibold">Edge Ticks</span>, plus 960 ft wrapped table export and selectable text height (default 10).</li>
              <li><strong className="text-amber-400">Diagram of Survey &amp; Movable Stations:</strong> Parcel polygon, corner labels, closure point, and control station are independently movable; radiation rays follow the control station base without moving the plot. Distant control stations are excluded from site plan DXF by default for clean Zoom-to-Fit.</li>
              <li><strong className="text-pink-400">Boundary Line, Inset Edging &amp; Regional Numbers:</strong> Connect corners with Normal solid, Peg &amp; Dot, or Dashed lines with inward red offset ribbon edging and 1-click regional prefix batch replacement.</li>
              <li><strong className="text-amber-300">Custom Placement &amp; Statutory 3-Column Official Footer:</strong> Configure Table and North Arrow placement alongside bounded Column 1 Certification, Column 2 APPROVED SEAL, and Column 3 Regional Surveyor / For Director of Surveys blocks.</li>
              <li><strong className="text-blue-300">DXF Import &amp; Elevation Profiles:</strong> Import existing survey CAD drawings directly into MapForge and generate cross-section elevation transects.</li>
            </ul>
          </div>
        ),
      },
      {
        id: 'gis-drawing-suite',
        category: 'gis',
        categoryLabel: 'GIS Map',
        title: '20. Web GIS Drawing Suite & Coordinate Entry',
        icon: <Pencil className="w-5 h-5 text-purple-400" />,
        summary: 'Point markers, polygon areas, 4-corner cadastral box, and manual coordinate entry.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Fast on-map drawing, coordinate extraction, and live area calculations on satellite maps:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong className="text-amber-300">Point Marker Tool:</strong> Click on map to place labeled survey points.</li>
              <li><strong className="text-blue-300">Line Transect Tool:</strong> Vertex-by-vertex distance measurement.</li>
              <li><strong className="text-purple-300">Polygon Area Tool:</strong> Auto-close polygon with color fill and live acreage HUD.</li>
              <li><strong className="text-pink-300">4-Corner Cadastral Box:</strong> Click 4 corners around a parcel to immediately generate a site plan sheet.</li>
              <li><strong className="text-emerald-300">Coordinate Entry Tool:</strong> Type known Easting/Northing or Lat/Lon values to plot precision stations.</li>
              <li><strong className="text-amber-400">Town & Locality Search (v3.1.8):</strong> Instant search bar for towns across Ghana (Tema, Mankessim, Dawhenya, Dodowa, etc.) with animated coordinate pin and smooth bounds framing.</li>
            </ul>
          </div>
        ),
        actionButton: onOpenCoordTool
          ? {
              label: 'Open Coordinate Entry Tool',
              icon: <Crosshair className="w-3.5 h-3.5" />,
              onClick: () => {
                onOpenCoordTool();
                setDisplayMode('popup');
              },
            }
          : undefined,
      },
      {
        id: 'mobile-touch',
        category: 'gis',
        categoryLabel: 'Mobile Field Tools',
        title: '21. Mobile Pinch-to-Zoom & Field Touch Gestures',
        icon: <ZoomIn className="w-5 h-5 text-emerald-400" />,
        summary: 'Two-finger pinch zooming, panning, and long-press editing for surveyors in the field.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              MapForge delivers full mobile touch gesture parity across all smartphones and tablets:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong className="text-emerald-300">Plan Sheet Pinch-to-Zoom:</strong> Pinch-in and pinch-out on the official site plan sheet on any smartphone.</li>
              <li><strong className="text-cyan-300">CAD Studio Touch Panning:</strong> Smooth two-finger zoom and drag navigation across vector survey canvases.</li>
              <li><strong className="text-amber-300">Directional Nudge Controls:</strong> Single-pixel arrow pads appear automatically on mobile when adjusting sheet elements.</li>
            </ul>
          </div>
        ),
      },
      {
        id: 'geodesy-export',
        category: 'data',
        categoryLabel: 'Geodesy & Export',
        title: '22. Ghana National Grid (EPSG:2136) & Export Suite',
        icon: <Download className="w-5 h-5 text-amber-400" />,
        summary: 'Rigorous geodetic transformations (Isaac Tetteh-Apotey, DOI: 10.5281/zenodo.18133088) and multi-format exports.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              MapForge embeds authoritative research by <strong className="text-amber-300">Isaac Tetteh-Apotey</strong> (DOI: 10.5281/zenodo.18133088) for Ghana National Grid transformations:
            </p>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1 font-mono text-[10px]">
              <div className="flex justify-between">
                <span className="text-slate-500">CRS Identifier:</span>
                <span className="text-emerald-400 font-bold">EPSG:2136 (Ghana National Grid)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Survey Foot Conversion:</span>
                <span className="text-slate-200">1 ft = 0.3047997101815088 m</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">False Easting:</span>
                <span className="text-slate-200">900,000 Gold Coast Feet</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">False Northing:</span>
                <span className="text-slate-200">0 Gold Coast Feet</span>
              </div>
            </div>
          </div>
        ),
        actionButton: {
          label: 'Load Python Demo Code',
          icon: <Sparkles className="w-3.5 h-3.5" />,
          onClick: () => {
            onTrySampleCode();
            setDisplayMode('popup');
          },
        },
      },
      {
        id: 'movable-ui-v319',
        category: 'gis',
        categoryLabel: 'Spatial UI & Layout',
        title: '23. Movable HUDs, Interactive Guide & Movable Menu Bar (v3.1.9)',
        icon: <Move className="w-5 h-5 text-amber-400" />,
        summary: 'Freely lift and position the Interactive User Guide, Coordinate Extractor pop-up, Area Tool HUD, and reorder or float menu bar items.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              In <strong className="text-amber-400">MapForge v3.1.9</strong>, all floating HUDs and menu controls can be lifted and moved anywhere across your screen without blocking map features:
            </p>
            <ul className="list-disc pl-4 space-y-1.5 text-slate-300 text-[11px]">
              <li>
                <strong className="text-amber-300">Movable Interactive User Guide:</strong> Click and drag the guide&apos;s header banner or corner icon to position it anywhere. Includes a <span className="text-amber-300 font-semibold">Reset Pos</span> button to return to the default corner.
              </li>
              <li>
                <strong className="text-cyan-300">Movable Coordinate Extractor Pop-up:</strong> The 4-corner extraction HUD now has a drag handle and persistent position memory so it never obscures parcel corners or roads during field probing.
              </li>
              <li>
                <strong className="text-pink-300">Movable Area Calculation HUD:</strong> Freely relocate the live perimeter and acreage measurement box across the canvas during vertex plotting.
              </li>
              <li>
                <strong className="text-emerald-300">Movable Menu Bar Items:</strong> Reorder buttons along the top navigation bar by dragging or using the <span className="text-emerald-300 font-semibold">Move Items</span> manager.
              </li>
              <li>
                <strong className="text-purple-300">Floating Menu Bar:</strong> Click <span className="text-purple-300 font-semibold">Float</span> on the menu bar to lift the entire navigation toolbar into a movable floating widget, or click <span className="text-purple-300 font-semibold">Dock</span> to return it to the top.
              </li>
            </ul>
          </div>
        ),
      },
      {
        id: 'cadastral-v329-features',
        category: 'cadastral',
        categoryLabel: 'Cadastral Plan (v3.2.9)',
        title: '24. Regional Numbers, Movable Stations & Boundary Inset Edging (v3.2.9)',
        icon: <Layers className="w-5 h-5 text-amber-400" />,
        summary: 'Batch replace regional numbers, edit CSV/polygon corner labels, move diagram control stations with adaptive rays, outward label alignment, and statutory boundary line & pink/red inset edging.',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              In <strong className="text-amber-400">MapForge v3.2.9</strong>, the Cadastral Plan Studio introduces powerful precision tools for Ghanaian cadastral survey plans:
            </p>
            <ul className="list-disc pl-4 space-y-2 text-slate-300 text-[11px]">
              <li>
                <strong className="text-amber-300">Regional Number Batch Standardization (Details Tab):</strong> In standard Ghanaian practice (e.g. for corner beacon <span className="text-white font-semibold">SGGA B1258/26/1</span>), <span className="text-amber-300 font-semibold">SGGA B1258/26</span> represents the statutory Regional Number (Pillar Prefix). Open the <em>Details</em> tab to replace this prefix across all corners with 1 click using <span className="text-amber-300 font-semibold">Apply to All</span> or standard presets (<code className="bg-slate-800 px-1 py-0.5 rounded text-amber-200">SGGA B1258/26</code>, <code className="bg-slate-800 px-1 py-0.5 rounded text-amber-200">SGGA.C3335/26</code>, etc.).
              </li>
              <li>
                <strong className="text-cyan-300">Corner Beacon Labels Editor (CSV & Polygon Area Tool):</strong> Directly inspect and edit individual beacon labels in the Details tab. Edits synchronize instantly across the Site Plan, Plan Data Schedule, Diagram of Survey, and AutoCAD DXF/DWG exports.
              </li>
              <li>
                <strong className="text-emerald-300">Movable Diagram of Survey Control Stations & Adaptive Rays:</strong> You can click on the Control Point base marker in the Diagram of Survey and drag it in any direction. All radiation rays dynamically follow the base of the control station while the parcel remains stationary. This prevents radiation rays from obstructing the closure check line when oriented along similar azimuth angles. Includes a <span className="text-emerald-300 font-semibold">Reset</span> button.
              </li>
              <li>
                <strong className="text-blue-300">Statutory Outward Site Plan Corner Label Alignment:</strong> Site plan beacon labels are automatically positioned with a default radial offset distance equal to the text height (<span className="text-amber-300 font-semibold">10px</span>), pointing strictly away from the parcel centroid so labels never cross inside the plot boundary.
              </li>
              <li>
                <strong className="text-pink-300">Boundary Line Styles & Inset Statutory Edging (Pink/Red Ribbon):</strong> Connect plot corners with <span className="text-white font-semibold">Normal (Solid)</span>, statutory <span className="text-white font-semibold">Peg & Dot</span>, or <span className="text-white font-semibold">Dashed</span> line types in Black (<code className="bg-slate-800 px-1 py-0.5 rounded text-slate-300">#000000</code>). Statutory edge is rendered via a parallel inward offset polygon in Red (<code className="bg-slate-800 px-1 py-0.5 rounded text-red-300">#ef4444</code>), giving the traditional pink/red edged boundary ribbon appearance with configurable offset distance.
              </li>
            </ul>
          </div>
        ),
        actionButton: {
          label: 'Open Cadastral Plan Studio',
          icon: <FileSpreadsheet className="w-3.5 h-3.5" />,
          onClick: () => {
            onOpenCadastralPlan();
            setDisplayMode('popup');
          },
        },
      },
    ],
    [onOpenCSVImport, onOpenCadastralPlan, onOpenCoordTool, onSwitchToCad, onTrySampleCode]
  );

  // If initialTopicId was passed, navigate to it
  useEffect(() => {
    if (initialTopicId) {
      const idx = steps.findIndex((s) => s.id === initialTopicId);
      if (idx >= 0) {
        setCurrentStepIndex(idx);
        setSelectedCategory(steps[idx].category);
      }
    }
  }, [initialTopicId, steps]);

  // Categories list
  const categories: { id: GuideCategory; label: string; count: number }[] = [
    { id: 'workflow', label: 'Cadastral CSV Workflow', count: 8 },
    { id: 'all', label: 'All Features', count: 25 },
    { id: 'cadastral', label: 'Cadastral Plan (A4–A0)', count: 8 },
    { id: 'cad', label: 'CAD Studio', count: 2 },
    { id: 'cogo', label: 'COGO & Traverse', count: 1 },
    { id: 'gis', label: 'Web GIS & Draw', count: 4 },
    { id: 'data', label: 'Data & Geodesy', count: 1 },
  ];

  // Filter steps by category and search query
  const filteredSteps = useMemo(() => {
    return steps.filter((step) => {
      const matchesCategory = selectedCategory === 'all' || step.category === selectedCategory;
      const matchesSearch =
        searchQuery.trim() === '' ||
        step.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        step.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
        step.categoryLabel.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [steps, selectedCategory, searchQuery]);

  // Active step
  const activeStep = filteredSteps[currentStepIndex] || filteredSteps[0] || steps[0];

  if (!isOpen) return null;

  // -------------------------------------------------------------
  // MODE 1: MINIMIZED PILL
  // -------------------------------------------------------------
  if (displayMode === 'minimized') {
    return (
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[1100000] bg-slate-900/98 border border-amber-500/80 px-3.5 py-2 rounded-full shadow-2xl flex items-center gap-2.5 animate-in fade-in zoom-in-95 duration-200">
        <div
          className="flex items-center gap-2 cursor-pointer select-none"
          onClick={() => setDisplayMode('popup')}
          title="Click to restore Walkthrough Pop-up Screen"
        >
          <BookOpen className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
          <span className="text-xs font-bold text-amber-300 truncate max-w-[200px]">
            {activeStep.stageNumber ? `Stage ${activeStep.stageNumber}: ` : ''}
            {activeStep.title.split(': ')[1] || activeStep.title.split('. ')[1] || activeStep.title}
          </span>
          <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
            {currentStepIndex + 1}/{filteredSteps.length}
          </span>
        </div>
        <div className="flex items-center gap-1 pl-1 border-l border-slate-800">
          <button
            onClick={() => setDisplayMode('popup')}
            className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Pop-up Window (Workspace Visible)"
          >
            <Layout className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setDisplayMode('modal')}
            className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Full Screen Guide"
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

  // -------------------------------------------------------------
  // MODE 2: POP-UP WINDOW (WORKSPACE VISIBLE!)
  // Both Windows/Desktop and Mobile have dedicated non-blocking layouts
  // -------------------------------------------------------------
  if (displayMode === 'popup') {
    // Desktop Dock Classes
    const dockClasses = {
      'bottom-right': 'sm:bottom-4 sm:right-4',
      'top-right': 'sm:top-16 sm:right-4',
      'bottom-left': 'sm:bottom-4 sm:left-4',
      'top-left': 'sm:top-16 sm:left-4',
    }[desktopDockPosition];

    return (
      <div className="fixed inset-0 z-[1100000] pointer-events-none flex flex-col justify-end sm:justify-start">
        {/* Floating Pop-up Window */}
        <div
          ref={popupDrag.elementRef}
          style={popupDrag.draggableStyle}
          className={`pointer-events-auto bg-slate-900 border-2 border-amber-500/80 rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-200 
            w-full sm:w-[480px] max-w-full sm:max-w-[calc(100vw-32px)] 
            ${isMobileCollapsed ? 'h-16' : 'max-h-[52vh] sm:max-h-[82vh] h-auto'}
            ${popupDrag.position ? '' : `fixed bottom-0 left-0 right-0 sm:left-auto sm:right-auto ${dockClasses}`}
            ${popupDrag.isDragging ? 'ring-2 ring-amber-400 shadow-amber-500/30' : ''}
          `}
        >
          {/* Pop-up Header */}
          <div
            {...popupDrag.dragHandleProps}
            className="px-3.5 py-2.5 bg-slate-950/95 border-b border-slate-800 flex items-center justify-between select-none cursor-grab active:cursor-grabbing"
            title="Click and drag to lift and position anywhere on screen"
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-400 shrink-0 flex items-center gap-1">
                <GripHorizontal className="w-3.5 h-3.5" />
                <BookOpen className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-extrabold text-xs text-white tracking-tight">Interactive Guide</span>
                  {activeStep.stageNumber && (
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Stage {activeStep.stageNumber}/7
                    </span>
                  )}
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-mono text-emerald-300 bg-emerald-950/60 border border-emerald-500/30 hidden sm:inline-block">
                    Movable Pop-up
                  </span>
                </div>
              </div>
            </div>

            {/* Window Controls */}
            <div className="flex items-center gap-1 shrink-0" data-no-drag>
              {popupDrag.position && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    popupDrag.resetPosition();
                  }}
                  className="p-1 rounded text-amber-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer text-[10px] font-mono flex items-center gap-0.5"
                  title="Reset Pop-up Position to Default Corner"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="text-[9px] hidden sm:inline">Reset</span>
                </button>
              )}

              {/* Desktop Corner Switcher */}
              {!popupDrag.position && (
                <div className="hidden sm:flex items-center gap-0.5 pr-1 border-r border-slate-800">
                  <button
                    onClick={() =>
                      setDesktopDockPosition((prev) =>
                        prev === 'bottom-right'
                          ? 'top-right'
                          : prev === 'top-right'
                          ? 'top-left'
                          : prev === 'top-left'
                          ? 'bottom-left'
                          : 'bottom-right'
                      )
                    }
                    className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer text-[10px] font-mono flex items-center gap-0.5"
                    title="Move Pop-up to different screen corner"
                  >
                    <Pin className="w-3 h-3 text-amber-400" />
                    <span className="text-[9px] uppercase">{desktopDockPosition.replace('-', ' ')}</span>
                  </button>
                </div>
              )}

              {/* Mobile collapse handle */}
              <button
                onClick={() => setIsMobileCollapsed(!isMobileCollapsed)}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 sm:hidden transition-colors cursor-pointer"
                title={isMobileCollapsed ? 'Expand Pop-up' : 'Collapse Pop-up'}
              >
                {isMobileCollapsed ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>

              {/* Minimize to capsule pill */}
              <button
                onClick={() => setDisplayMode('minimized')}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                title="Minimize to Corner Capsule"
              >
                <Minimize2 className="w-3.5 h-3.5" />
              </button>

              {/* Expand to full 2-column modal */}
              <button
                onClick={() => setDisplayMode('modal')}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                title="Expand to Full Screen Guide"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>

              {/* Close */}
              <button
                onClick={onClose}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                title="Close Guide"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {!isMobileCollapsed && (
            <>
              {/* Search Bar & Category Switcher */}
              <div className="px-3 py-1.5 bg-slate-950/80 border-b border-slate-800 flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search feature or stage (e.g. CSV, A3, Table, Grid)..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentStepIndex(0);
                    }}
                    className="w-full pl-7 pr-3 py-1 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-500/50"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-[10px]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value as GuideCategory);
                    setCurrentStepIndex(0);
                  }}
                  className="bg-slate-900 border border-slate-800 rounded-lg text-[11px] font-bold text-amber-300 py-1 px-2 focus:outline-none shrink-0"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label} ({c.count})
                    </option>
                  ))}
                </select>
              </div>

              {/* STAGE STEPPER BAR: Always visible for the 7 Cadastral CSV Stages */}
              <div className="px-3 py-1.5 bg-slate-950/90 border-b border-slate-800/80 flex items-center justify-between gap-1 overflow-x-auto scrollbar-none">
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider">
                    Stages:
                  </span>
                </div>
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
                  {[
                    { num: 1, label: 'CSV', id: 'csv-stage-1' },
                    { num: 2, label: 'Roles', id: 'csv-stage-2' },
                    { num: 3, label: 'Paper', id: 'csv-stage-3' },
                    { num: 4, label: 'Titles', id: 'csv-stage-4' },
                    { num: 5, label: 'Table', id: 'csv-stage-5' },
                    { num: 6, label: 'Grid', id: 'csv-stage-6' },
                    { num: 7, label: 'Sheet', id: 'csv-stage-7' },
                  ].map((stg) => {
                    const isCurrent = activeStep.id === stg.id;
                    return (
                      <button
                        key={stg.num}
                        onClick={() => {
                          setSelectedCategory('workflow');
                          const idx = steps.findIndex((s) => s.id === stg.id);
                          if (idx >= 0) setCurrentStepIndex(idx);
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold whitespace-nowrap transition-all cursor-pointer border ${
                          isCurrent
                            ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                            : 'bg-slate-900 text-slate-400 hover:text-slate-200 border-slate-800'
                        }`}
                        title={`Jump to Stage ${stg.num}: ${stg.label}`}
                      >
                        {stg.num}. {stg.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step Title & Action Banner */}
              <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 shrink-0">
                    {activeStep.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono text-amber-400 font-bold uppercase tracking-wider">
                      {activeStep.categoryLabel}
                    </div>
                    <div className="text-xs font-extrabold text-white truncate">
                      {activeStep.title}
                    </div>
                  </div>
                </div>

                {/* 1-Click Interactive Action Button */}
                {activeStep.actionButton && (
                  <button
                    onClick={activeStep.actionButton.onClick}
                    className="px-2.5 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-300 font-bold text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-sm"
                  >
                    {activeStep.actionButton.icon}
                    <span>{activeStep.actionButton.label}</span>
                  </button>
                )}
              </div>

              {/* Pop-up Content Body (Scrollable) */}
              <div className="p-3 sm:p-4 overflow-y-auto max-h-[34vh] sm:max-h-[50vh] text-slate-300">
                {activeStep.content}
              </div>

              {/* Pop-up Footer Stepper Controls */}
              <div className="px-3 py-2 bg-slate-950 border-t border-slate-800 flex items-center justify-between select-none">
                <button
                  onClick={() => setCurrentStepIndex((prev) => Math.max(0, prev - 1))}
                  disabled={currentStepIndex === 0}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Previous
                </button>

                <div className="flex items-center gap-3">
                  <div className="text-[10px] font-mono text-slate-400">
                    Step {currentStepIndex + 1} of {filteredSteps.length}
                  </div>
                  <label className="hidden sm:flex items-center gap-1.5 cursor-pointer text-[10px] text-slate-400 hover:text-amber-300 transition-colors">
                    <input
                      type="checkbox"
                      checked={doNotShowAgain}
                      onChange={(e) => handleToggleDoNotShowAgain(e.target.checked)}
                      className="rounded border-slate-700 text-amber-500 focus:ring-0 cursor-pointer w-3 h-3"
                    />
                    <span>Do not show at startup</span>
                  </label>
                </div>

                {currentStepIndex < filteredSteps.length - 1 ? (
                  <button
                    onClick={() =>
                      setCurrentStepIndex((prev) => Math.min(filteredSteps.length - 1, prev + 1))
                    }
                    className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={onClose}
                    className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                  >
                    Done!
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MODE 3: FULL SCREEN 2-COLUMN MODAL (LIFTABLE & POSITIONABLE!)
  // -------------------------------------------------------------
  return (
    <div
      className="fixed inset-0 z-[1100000] flex items-center justify-center p-2 sm:p-4 pointer-events-none bg-black/60 backdrop-blur-sm transition-colors duration-200 animate-in fade-in duration-200"
    >
      <div
        ref={modalDrag.elementRef}
        style={isMobileScreen ? undefined : modalDrag.draggableStyle}
        className={`pointer-events-auto bg-slate-900 border-2 border-amber-500/70 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-200 w-full max-w-5xl h-[95vh] sm:h-[92vh] max-h-[860px] ${
          modalDrag.isDragging ? 'ring-2 ring-amber-400 shadow-amber-500/30' : ''
        }`}
      >
        {/* Modal Top Header - Drag handle active on desktop */}
        <div
          {...(!isMobileScreen ? modalDrag.dragHandleProps : {})}
          className={`px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between select-none shrink-0 ${
            !isMobileScreen ? 'cursor-grab active:cursor-grabbing' : ''
          }`}
          title={!isMobileScreen ? "Click and drag to lift and position User Guide anywhere on screen" : undefined}
        >
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="p-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center gap-1 shrink-0">
              <GripHorizontal className="w-3.5 h-3.5 text-amber-400 hidden sm:inline" />
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="font-extrabold text-xs sm:text-sm text-white tracking-tight truncate">
                  Interactive User Guide
                </h2>
                <span className="px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                  v3.3.6
                </span>
                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono text-cyan-300 bg-cyan-500/20 border border-cyan-500/30 hidden sm:inline-block">
                  25 Guides
                </span>
              </div>
              <p className="text-[10px] text-slate-400 hidden md:block truncate">
                Ghana Grid (EPSG:2136) surveying, Cadastral Plan CSV workflows, and CAD drafting.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0" data-no-drag>
            {modalDrag.position && !isMobileScreen && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  modalDrag.resetPosition();
                }}
                className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-400 hover:text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                title="Reset Guide Position to Center"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-[11px]">Reset Center</span>
              </button>
            )}

            {/* Pop-out to floating pop-up screen (desktop only) */}
            <button
              onClick={() => setDisplayMode('popup')}
              className="hidden sm:flex px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold items-center gap-1 transition-colors cursor-pointer"
              title="Pop-out to Floating Window (Workspace Visible)"
            >
              <Layout className="w-3.5 h-3.5" />
              <span>Float</span>
            </button>
            <button
              onClick={() => setDisplayMode('minimized')}
              className="hidden sm:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Minimize to Corner Pill"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer ml-1"
              title="Close Guide"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile View Switcher Tab Bar */}
        <div className="md:hidden px-3 py-1.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex bg-slate-900 p-0.5 rounded-xl border border-slate-800 text-xs w-full">
            <button
              type="button"
              onClick={() => setMobileTab('topics')}
              className={`flex-1 py-1.5 px-2 rounded-lg font-bold text-center transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                mobileTab === 'topics'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>All Topics ({filteredSteps.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('content')}
              className={`flex-1 py-1.5 px-2 rounded-lg font-bold text-center transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                mobileTab === 'content'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Guide Content (#{currentStepIndex + 1})</span>
            </button>
          </div>
        </div>

        {/* Category Pills & Search Filter Bar */}
        <div className={`px-3 sm:px-4 py-2 bg-slate-950/80 border-b border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0 ${
          isMobileScreen && mobileTab === 'content' ? 'hidden' : 'flex'
        }`}>
          {/* Category Pills */}
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none w-full sm:w-auto py-0.5 custom-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setCurrentStepIndex(0);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  selectedCategory === cat.id
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                }`}
              >
                {cat.label} ({cat.count})
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search features (e.g. CSV, A3, Table)..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentStepIndex(0);
              }}
              className="w-full pl-8 pr-3 py-1 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-500/50"
            />
          </div>
        </div>

        {/* Modal Main Content: Left Sidebar List + Right Detail View */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
          {/* Left Sidebar Topics List */}
          <div className={`${
            mobileTab === 'topics' ? 'flex' : 'hidden'
          } md:flex w-full md:w-72 border-r border-slate-800 bg-slate-950/50 overflow-y-auto flex-col shrink-0 custom-scrollbar`}>
            <div className="p-2 space-y-1">
              {filteredSteps.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500 italic">
                  No features found matching "{searchQuery}".
                </div>
              ) : (
                filteredSteps.map((step, idx) => (
                  <button
                    key={step.id}
                    onClick={() => {
                      setCurrentStepIndex(idx);
                      if (isMobileScreen) setMobileTab('content');
                    }}
                    className={`w-full text-left p-2.5 sm:p-2 rounded-xl transition-all flex items-start gap-2.5 cursor-pointer ${
                      activeStep.id === step.id
                        ? 'bg-amber-500/20 text-white border border-amber-500/50 shadow-sm'
                        : 'text-slate-300 hover:bg-slate-800/80 border border-transparent'
                    }`}
                  >
                    <div className="p-1 rounded-lg bg-slate-900 border border-slate-800 shrink-0 mt-0.5">
                      {step.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-amber-400/90 font-bold uppercase tracking-wider">
                          {step.categoryLabel}
                        </span>
                        <span className="text-[9px] font-mono text-slate-500">
                          #{idx + 1}
                        </span>
                      </div>
                      <div className="text-xs font-bold truncate text-slate-100">
                        {step.title.split(': ')[1] || step.title.split('. ')[1] || step.title}
                      </div>
                      <p className="text-[10px] text-slate-400 truncate">{step.summary}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Right Topic Detail View */}
          <div className={`${
            mobileTab === 'content' ? 'flex' : 'hidden'
          } md:flex flex-1 flex-col overflow-hidden bg-slate-900/40 min-w-0`}>
            {/* Step Header */}
            <div className="p-3 sm:p-4 border-b border-slate-800/80 bg-slate-950/30 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <div className="p-1.5 sm:p-2 rounded-xl bg-slate-800 border border-slate-700/80 shadow-inner shrink-0">
                  {activeStep.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-1.5 py-0.2 rounded text-[9px] sm:text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                      Step {currentStepIndex + 1} of {filteredSteps.length}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium truncate">
                      {activeStep.categoryLabel}
                    </span>
                  </div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-white mt-0.5 truncate">
                    {activeStep.title}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {/* Mobile Back to Topics Button */}
                <button
                  type="button"
                  onClick={() => setMobileTab('topics')}
                  className="md:hidden px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer border border-slate-700"
                  title="View all topics list"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span className="text-[11px]">All Topics</span>
                </button>

                {/* Action Button */}
                {activeStep.actionButton && (
                  <button
                    onClick={activeStep.actionButton.onClick}
                    className="hidden md:flex px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-300 font-bold text-xs items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                  >
                    {activeStep.actionButton.icon}
                    <span>{activeStep.actionButton.label}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Step Content Body with Custom Scrollbar */}
            <div className="flex-1 p-3.5 sm:p-6 overflow-y-auto space-y-4 max-w-none text-slate-200 custom-scrollbar">
              {activeStep.content}

              {activeStep.actionButton && (
                <div className="mt-4 pt-3 border-t border-slate-800 md:hidden flex justify-end">
                  <button
                    onClick={activeStep.actionButton.onClick}
                    className="w-full px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {activeStep.actionButton.icon}
                    <span>{activeStep.actionButton.label}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Bottom Footer Controls */}
        <div className="px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between select-none gap-2 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => {
                setCurrentStepIndex((prev) => Math.max(0, prev - 1));
                if (isMobileScreen) setMobileTab('content');
              }}
              disabled={currentStepIndex === 0}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 text-slate-200 text-xs font-bold flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer shadow-sm"
            >
              <ChevronLeft className="w-3.5 sm:w-4 h-3.5 sm:h-4" /> Prev
            </button>

            <label className="flex items-center gap-1.5 cursor-pointer text-[10px] sm:text-xs text-slate-400 hover:text-amber-300 transition-colors select-none">
              <input
                type="checkbox"
                checked={doNotShowAgain}
                onChange={(e) => handleToggleDoNotShowAgain(e.target.checked)}
                className="rounded border-slate-700 text-amber-500 focus:ring-0 cursor-pointer w-3.5 h-3.5"
              />
              <span className="hidden sm:inline">Do not show guide on startup</span>
              <span className="sm:hidden text-[10px]">Don&apos;t show on startup</span>
            </label>
          </div>

          {/* Step indicator pills */}
          <div className="hidden lg:flex items-center gap-1.5 overflow-x-auto max-w-md py-1">
            {filteredSteps.map((_, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setCurrentStepIndex(idx);
                  if (isMobileScreen) setMobileTab('content');
                }}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  currentStepIndex === idx
                    ? 'bg-amber-400 w-6'
                    : 'bg-slate-700 hover:bg-slate-500 w-2'
                }`}
                title={`Jump to Topic ${idx + 1}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {currentStepIndex < filteredSteps.length - 1 ? (
              <button
                onClick={() => {
                  setCurrentStepIndex((prev) => Math.min(filteredSteps.length - 1, prev + 1));
                  if (isMobileScreen) setMobileTab('content');
                }}
                className="px-3 sm:px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                Next <ChevronRight className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="px-3 sm:px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                Finished! Ready to Map
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
