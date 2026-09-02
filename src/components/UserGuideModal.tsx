import React, { useState, useMemo } from 'react';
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
} from 'lucide-react';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTrySampleCode: () => void;
  onOpenCadastralPlan?: () => void;
  onSwitchToCad?: () => void;
  onSwitchToGis?: () => void;
  onOpenCoordTool?: () => void;
}

type GuideCategory = 'all' | 'cadastral' | 'cad' | 'cogo' | 'gis' | 'data';

interface GuideStep {
  id: string;
  category: GuideCategory;
  categoryLabel: string;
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
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<GuideCategory>('all');

  const steps: GuideStep[] = useMemo(() => [
    {
      id: 'workspaces',
      category: 'gis',
      categoryLabel: 'Workspaces',
      title: '1. Dual Workspace Modes (GIS vs Cadastral Studio)',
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
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>How to Use:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li>Click the <strong>GIS Map</strong> or <strong>Cadastral Studio</strong> button in the top header switcher at any time.</li>
              <li>Data automatically synchronizes: beacons, points, and boundary lines drawn in one mode are immediately available in the other.</li>
            </ul>
          </div>
        </div>
      ),
      actionButton: onSwitchToCad ? {
        label: 'Switch to Cadastral Studio',
        icon: <Compass className="w-3.5 h-3.5" />,
        onClick: () => {
          onSwitchToCad();
          onClose();
        },
      } : undefined,
    },
    {
      id: 'cadastral-generator',
      category: 'cadastral',
      categoryLabel: 'Cadastral Plan',
      title: '2. Official Lands Commission Cadastral Plan (A4–A0 Standard)',
      icon: <FileText className="w-5 h-5 text-pink-400" />,
      summary: 'Produce statutory site plans complying with Ghana Lands Commission regulations.',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            The Cadastral Plan Studio produces authentic site plans complying strictly with the <strong className="text-pink-300">Ghana Lands Commission (Survey & Mapping Division)</strong> layout regulations.
          </p>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 font-mono text-[11px]">
            <div className="text-slate-200 font-bold flex items-center justify-between">
              <span className="text-amber-400">📄 Proportional Multi-Grid Scaling:</span>
              <span className="text-slate-400 text-[10px]">Auto-scaled for each sheet size</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px] text-slate-300">
              <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-pink-300 font-bold">A4 Canvas:</span> 1×1 grid (4 neatline corner ticks)
              </div>
              <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-pink-300 font-bold">A3 Canvas:</span> 2×2 grid (9 intersection ticks)
              </div>
              <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-pink-300 font-bold">A2 Canvas:</span> 3×3 grid (16 intersection ticks)
              </div>
              <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-pink-300 font-bold">A1 Canvas:</span> 5×5 grid (36 intersection ticks)
              </div>
              <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-pink-300 font-bold">A0 Canvas:</span> 7×7 grid (64 intersection ticks)
              </div>
              <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-pink-300 font-bold">Neatlines:</span> 2.5px crisp double border
              </div>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>How to Use:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li>Click <strong>Cadastral Plan</strong> from the top menu, left features menu, or from Cadastral Studio.</li>
              <li>Click the <strong>Paper Size selector</strong> in the header to switch between A4, A3, A2, A1, or A0. The layout, text sizes, and grids scale dynamically.</li>
              <li>Select your statutory scale (1:1,250, 1:2,500, 1:5,000, 1:10,000 up to 1:100,000) for automatic grid recalculation.</li>
              <li>Click <strong>Print</strong> for 100% paper scale print output or <strong>PNG</strong> for digital distribution.</li>
            </ul>
          </div>
        </div>
      ),
      actionButton: onOpenCadastralPlan ? {
        label: 'Open Cadastral Site Plan',
        icon: <FileText className="w-3.5 h-3.5" />,
        onClick: () => {
          onOpenCadastralPlan();
          onClose();
        },
      } : undefined,
    },
    {
      id: 'movable-grid-text',
      category: 'cadastral',
      categoryLabel: 'Cadastral Plan',
      title: '3. Movable Grid Coordinate Text & Line Extensions',
      icon: <Move className="w-5 h-5 text-cyan-400" />,
      summary: 'Drag Easting and Northing coordinate annotations freely with automatic leader lines.',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            Never suffer from overlapping text! You can position Easting and Northing coordinate labels anywhere along sheet margins:
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[11px]">
            <div className="flex items-center gap-2 text-cyan-300 font-bold">
              <Move className="w-4 h-4 text-cyan-400" />
              <span>Interactive Dragging & Dynamic Leader Lines</span>
            </div>
            <p className="text-slate-300 font-sans text-[11px]">
              Click and drag any coordinate number (e.g. <code className="text-amber-300 font-mono">1,311,500 Ft</code> or <code className="text-amber-300 font-mono">390,500 Ft</code>) to shift it away from boundary lines or tables. An automatic dashed cyan leader line anchors the shifted label back to its neatline tick.
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>How to Use:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li>Hover your cursor over any Easting (top/bottom) or Northing (left/right) number on the plan sheet preview.</li>
              <li>Click and drag to slide the coordinate number. A leader line connects it automatically.</li>
              <li>In the <strong>Grid Setup</strong> tab, toggle <strong>Extend Lines</strong> to stretch grid tick lines to hit shifted labels.</li>
              <li>Click <strong>Reset Positions</strong> anytime to return coordinates to default alignment.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'custom-grid-bounds',
      category: 'cadastral',
      categoryLabel: 'Cadastral Plan',
      title: '4. Custom Starting & Ending Eastings and Northings',
      icon: <Sliders className="w-5 h-5 text-purple-400" />,
      summary: 'Specify exact statutory coordinate bounds and customized grid intervals.',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            Frame your boundary survey with exact statutory coordinate bounds matching municipal base sheets:
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[11px]">
            <div className="flex justify-between items-center text-slate-200 font-bold">
              <span className="text-purple-300">⚙️ Grid Setup Tab Controls:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-400 font-sans text-[11px]">
              <li><strong>Override Bounds:</strong> Enter exact minimum and maximum Easting/Northing coordinates in Gold Coast Feet.</li>
              <li><strong>Grid Intervals:</strong> Choose 250 ft, 500 ft, 1,000 ft, 2,000 ft, or custom intervals.</li>
              <li><strong>Auto-Center:</strong> One-click button computes the ideal isotropic bounding box around your boundary.</li>
            </ul>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>How to Use:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li>In the Cadastral Plan generator, select the <strong>Grid Setup</strong> tab.</li>
              <li>Check the <strong>Override Bounds</strong> toggle, then enter your desired boundary coordinates.</li>
              <li>Click <strong>Auto-Center on Boundary</strong> at any point to automatically recalibrate margins.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'movable-table-wcb',
      category: 'cadastral',
      categoryLabel: 'Cadastral Plan',
      title: '5. Movable Plan Data Table & WCB Bearing Formatting',
      icon: <Table className="w-5 h-5 text-amber-400" />,
      summary: 'Draggable boundary schedule table with Whole Circle Bearing DMS/DM formatting.',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            The boundary schedule data table can be placed anywhere on the plan sheet and formatted to strict surveyor specifications:
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[11px]">
            <div className="text-amber-300 font-bold">📐 Statutory Bearing & Distance Formatting:</div>
            <div className="space-y-1 text-slate-300 font-sans text-[11px]">
              <div>• <strong>Whole Circle Bearing (WCB):</strong> Toggle between <code className="text-amber-300 font-mono">DMS (DDD° MM' SS")</code> and <code className="text-amber-300 font-mono">DM (DDD° MM')</code>.</div>
              <div>• <strong>Distance Precision:</strong> Configure 0, 1, 2, 3, or 4 decimal places for statutory surveyor plans.</div>
              <div>• <strong>Multi-Unit Distance:</strong> Toggle dual display of Feet and Metres.</div>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>How to Use:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong>Click and drag the Data Table</strong> directly on the plan preview sheet to position it anywhere (top-left, top-right, or bottom).</li>
              <li>On mobile, use the on-screen <strong>Nudge Controls</strong> (↑, ↓, ←, →) for single-pixel precision.</li>
              <li>In the <strong>Plan Table</strong> tab, switch the <strong>Bearing Format</strong> button between DMS and DM.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'north-arrow-typography',
      category: 'cadastral',
      categoryLabel: 'Cadastral Plan',
      title: '6. Movable True North Arrow & Inline Typography Editing',
      icon: <Compass className="w-5 h-5 text-emerald-400" />,
      summary: 'Draggable Lands Commission fletched star north arrow and 1-click inline text editing.',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            Position the authentic Lands Commission True North arrow anywhere and edit plan text directly on the sheet:
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[11px]">
            <div className="text-emerald-300 font-bold">✏️ 1-Click Inline Text Editing:</div>
            <p className="text-slate-300 font-sans text-[11px]">
              Click directly on any text block on the site plan sheet to edit inline: Plan Title, Client Names, Locality, District, Region, Scale, Reference Meridian, or Surveyor declaration.
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>How to Use:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong>Drag North Arrow:</strong> Click and drag the Lands Commission fletched star north arrow anywhere on the sheet to avoid parcel lines.</li>
              <li><strong>Edit Text:</strong> Click on any heading, client name, or locality directly on the sheet to edit text in real time.</li>
              <li>The <strong>Titles & Info</strong> tab is also available to edit all fields in a structured form.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'footer-approved-seal',
      category: 'cadastral',
      categoryLabel: 'Cadastral Plan',
      title: '7. Adjustable Footer Columns & Approved Seal Stamping Box',
      icon: <Award className="w-5 h-5 text-yellow-400" />,
      summary: 'Dynamic 3-column statutory footer with dedicated stamping area for official rubber seals.',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            The 3-column statutory footer satisfies all institutional requirements of the Ghana Lands Commission:
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[11px]">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px]">
              <div className="p-2 rounded bg-slate-900 border border-slate-800">
                <span className="text-amber-300 font-bold">Col 1: Licensed Surveyor</span>
                <p className="text-slate-400 font-sans mt-0.5">Statutory declaration, signature, license no., date, and address.</p>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800">
                <span className="text-cyan-300 font-bold">Col 2: Lands Commission</span>
                <p className="text-slate-400 font-sans mt-0.5">Regional Director approval block, Cadastral Plan No., and CC No.</p>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800">
                <span className="text-emerald-300 font-bold">Col 3: Approved Seal</span>
                <p className="text-slate-400 font-sans mt-0.5">Clean, uncluttered box formatted specifically for physical stamping.</p>
              </div>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>How to Use:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong>Drag Column Dividers:</strong> Hover over the vertical border between footer columns and drag left or right to adjust column widths.</li>
              <li>Column 3 is reserved for official rubber-stamping and embossed institutional seals upon printing.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'cadastral-inquiry',
      category: 'cadastral',
      categoryLabel: 'Cadastral Plan',
      title: '8. Cadastral Plan Inquiry Terminal & Verification',
      icon: <Terminal className="w-5 h-5 text-cyan-400" />,
      summary: 'Verify bearings, inverse back bearings, and calculate statutory areas directly on the sheet.',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            An on-plan measurement terminal allows you to verify geometry without leaving the Cadastral Plan Generator:
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[11px]">
            <div className="text-cyan-300 font-bold">🔍 On-Sheet Inquiry Tools:</div>
            <ul className="list-disc pl-4 space-y-1 text-slate-400 font-sans text-[11px]">
              <li><strong>Line Bearing & Distance:</strong> Click any two beacons on the canvas to display forward bearing, back bearing (+180°), and distance in feet and metres.</li>
              <li><strong>Point Coordinates:</strong> Click any beacon or grid intersection to view exact Ghana Grid Easting/Northing and WGS84 Lat/Lon.</li>
              <li><strong>Area Verification:</strong> Click polygon vertices in sequence to verify acreage, hectares, and perches.</li>
            </ul>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>How to Use:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li>Click the <strong>Inquiry Suite</strong> button on the Cadastral Plan toolbar.</li>
              <li>Select your tool from the floating terminal HUD, then click beacons on the plan canvas.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'cad-studio-canvas',
      category: 'cad',
      categoryLabel: 'CAD Studio',
      title: '9. Cadastral Studio CAD Canvas & OSNAP Snapping',
      icon: <Crosshair className="w-5 h-5 text-pink-400" />,
      summary: 'Full survey CAD drafting environment with object snaps, symbology, and boundary schedules.',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            Cadastral Studio is a high-performance vector CAD interface built specifically for licensed surveyors and geomatics engineers:
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[11px]">
            <div className="text-pink-300 font-bold">🎯 Snapping & Symbology Engine:</div>
            <div className="space-y-1 text-slate-400 font-sans text-[11px]">
              <div>• <strong>Snap Modes:</strong> All (OSNAP + Grid + Polar 45°), Endpoint, Midpoint, Intersection, Grid (1000 ft / 500 ft / 100 ft / 50 ft), and Freehand.</div>
              <div>• <strong>Surveyor Beacons:</strong> Brass Pin, Concrete Pillar, Iron Rod, Iron Pin, Wooden Peg, and Buried Monument.</div>
              <div>• <strong>Live Schedule:</strong> Right panel computes Whole Circle Bearings, distances, perimeter, acreage, hectares, and perches in real time.</div>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>How to Use:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li>Press hotkeys: <kbd className="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">B</kbd> for Beacon, <kbd className="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">L</kbd> for Line, <kbd className="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">P</kbd> for Polyline, <kbd className="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">D</kbd> for Distance.</li>
              <li>Select your active <strong>Snap Mode</strong> from the top bar dropdown.</li>
              <li>Use the <strong>Command Terminal</strong> (<kbd className="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">DIST</kbd>, <kbd className="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">AREA</kbd>, <kbd className="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">BEARING</kbd>, <kbd className="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">ZOOM</kbd>) for keyboard drafting.</li>
            </ul>
          </div>
        </div>
      ),
      actionButton: onSwitchToCad ? {
        label: 'Launch Cadastral Studio',
        icon: <Crosshair className="w-3.5 h-3.5" />,
        onClick: () => {
          onSwitchToCad();
          onClose();
        },
      } : undefined,
    },
    {
      id: 'cogo-traverse',
      category: 'cogo',
      categoryLabel: 'COGO Suite',
      title: '10. Surveyor COGO & Bowditch Traverse Engine',
      icon: <Ruler className="w-5 h-5 text-emerald-400" />,
      summary: 'Coordinate geometry suite with Bowditch adjustment, radiation, setbacks, and parcel subdivision.',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            Complete geodetic calculations used by licensed surveyors across Ghana:
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[11px]">
            <ul className="list-disc pl-4 space-y-1 text-slate-300 font-sans text-[11px]">
              <li><strong className="text-amber-400">Forward Radiation:</strong> Radiate new boundary pillars from any base point using Whole Circle Bearing (<code className="text-amber-300 font-mono">D° M' S"</code>) and distance in feet.</li>
              <li><strong className="text-emerald-400">Bowditch Compass Rule Adjustment:</strong> Perform closed traverse closure computations, calculate linear misclosure, precision ratio (e.g. <code className="text-emerald-300 font-mono">1 : 25,400</code>), and auto-distribute corrections.</li>
              <li><strong className="text-blue-400">Inverse Calculations:</strong> Instant forward bearing, back bearing (+180°), $\Delta E$, $\Delta N$, and distance between stations.</li>
              <li><strong className="text-purple-400">Road Buffer & Setbacks:</strong> Generate statutory 50 ft or 100 ft road reservation buffer corridors along centerlines.</li>
              <li><strong className="text-pink-400">Proportional Subdivision:</strong> Partition cadastral plots into equal parcels or custom lot splits.</li>
            </ul>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>How to Use:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li>Open the left panel in Cadastral Studio and click the <strong>COGO</strong> tab.</li>
              <li>Select your calculation mode (Radiation, Bowditch, Inverse, Road Buffer, or Subdivision) and follow the guided prompts.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'dxf-elevation',
      category: 'data',
      categoryLabel: 'Data & CAD',
      title: '11. AutoCAD DXF & Terrain Elevation Profiles',
      icon: <Mountain className="w-5 h-5 text-indigo-400" />,
      summary: 'Seamless interoperability with desktop CAD (AutoCAD, Civil 3D, QGIS) and topographic cross-sections.',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            Exchange files directly with professional desktop software and analyze terrain contours:
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[11px]">
            <div className="space-y-1.5 text-slate-300 font-sans text-[11px]">
              <div>• <strong className="text-amber-400">AutoCAD R12 ASCII DXF Export & Import:</strong> Generates industry-standard DXF files with dedicated layers (<code className="text-amber-300 font-mono">SURVEY_BOUNDARY</code>, <code className="text-amber-300 font-mono">BEACONS</code>, <code className="text-amber-300 font-mono">BEACON_LABELS</code>, <code className="text-amber-300 font-mono">BEARINGS_DISTANCES</code>, <code className="text-amber-300 font-mono">GRID_NET</code>) compatible with AutoCAD, Civil 3D, QGIS, and Carlson Survey.</div>
              <div>• <strong className="text-cyan-400">Elevation Profile Generator:</strong> Draw a transect line across the site to inspect chainage stations (<code className="text-cyan-300 font-mono">0+00</code>, <code className="text-cyan-300 font-mono">1+50</code>), slope gradients (%), and min/max elevation deltas.</div>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>How to Use:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li>Click <strong>File &gt; Export DXF</strong> in Cadastral Studio to export drawings.</li>
              <li>Click <strong>File &gt; Import DXF</strong> to load existing CAD files directly into MapForge.</li>
              <li>Open the <strong>Elevation</strong> tab on the left panel to generate terrain cross-sections.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: 'gis-drawing-suite',
      category: 'gis',
      categoryLabel: 'GIS Map',
      title: '12. Web GIS Drawing Suite & Coordinate Entry',
      icon: <Pencil className="w-5 h-5 text-purple-400" />,
      summary: 'Point markers, polygon areas, 4-corner cadastral box, and manual coordinate entry.',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            Fast on-map drawing, coordinate extraction, and live area calculations on satellite maps:
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[11px]">
            <ul className="list-disc pl-4 space-y-1 text-slate-300 font-sans text-[11px]">
              <li><strong className="text-amber-300">Point Marker Tool:</strong> Click on map to place labeled survey points.</li>
              <li><strong className="text-blue-300">Line Transect Tool:</strong> Vertex-by-vertex distance measurement.</li>
              <li><strong className="text-purple-300">Polygon Area Tool:</strong> Auto-close polygon with color fill and live acreage HUD.</li>
              <li><strong className="text-pink-300">4-Corner Cadastral Box:</strong> Click 4 corners around a parcel to immediately generate a site plan sheet.</li>
              <li><strong className="text-emerald-300">Coordinate Entry Tool:</strong> Type known Easting/Northing or Lat/Lon values to plot precision stations.</li>
              <li><strong className="text-cyan-300">Undo & Redo:</strong> Full history stack with <kbd className="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">Ctrl+Z</kbd> / <kbd className="px-1 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">Ctrl+Y</kbd>.</li>
            </ul>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>How to Use:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li>In GIS Map mode, open the <strong>Drawing Suite</strong> menu on the top navigation bar.</li>
              <li>Choose your tool, then click on the map canvas to place vertices.</li>
              <li>Click <strong>Coordinate Entry Tool</strong> to type coordinates manually.</li>
            </ul>
          </div>
        </div>
      ),
      actionButton: onOpenCoordTool ? {
        label: 'Open Coordinate Entry Tool',
        icon: <Crosshair className="w-3.5 h-3.5" />,
        onClick: () => {
          onOpenCoordTool();
          onClose();
        },
      } : undefined,
    },
    {
      id: 'mobile-touch',
      category: 'gis',
      categoryLabel: 'Mobile Field Tools',
      title: '13. Mobile Pinch-to-Zoom & Field Touch Gestures',
      icon: <ZoomIn className="w-5 h-5 text-emerald-400" />,
      summary: 'Two-finger pinch zooming, panning, and long-press editing for surveyors in the field.',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            MapForge delivers full mobile touch gesture parity across all smartphones and tablets:
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[11px]">
            <ul className="list-disc pl-4 space-y-1 text-slate-300 font-sans text-[11px]">
              <li><strong className="text-emerald-300">Cadastral Plan Sheet Pinch-to-Zoom:</strong> Use two fingers to pinch-in and pinch-out on the official cadastral plan sheet preview on any smartphone or tablet.</li>
              <li><strong className="text-cyan-300">CAD Studio Touch Panning & Pinching:</strong> Smooth two-finger zoom and drag navigation across vector survey canvases.</li>
              <li><strong className="text-amber-300">Long-Press Touch Editing:</strong> Long press (450ms) on any beacon marker to open the quick rename and coordinate editor.</li>
              <li><strong className="text-purple-300">On-Screen Nudge Controls:</strong> Use directional arrows to move tables and labels with single-pixel accuracy.</li>
            </ul>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>How to Use:</span>
            </div>
            <p className="text-slate-300 text-[11px]">
              Simply use standard two-finger pinch and drag gestures on your touch screen. Directional nudge pads appear automatically on mobile when adjusting sheet elements.
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 'geodesy-export',
      category: 'data',
      categoryLabel: 'Geodesy & Export',
      title: '14. Ghana National Grid (EPSG:2136) & Export Suite',
      icon: <Download className="w-5 h-5 text-amber-400" />,
      summary: 'Rigorous geodetic transformations (Isaac Tetteh-Apotey, DOI: 10.5281/zenodo.18133088) and multi-format exports.',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            MapForge embeds authoritative research by <strong className="text-amber-300">Isaac Tetteh-Apotey</strong> (DOI: 10.5281/zenodo.18133088) for Ghana National Grid transformations:
          </p>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono text-[10px]">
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
          <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
            <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Multi-Format Export Workflows:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
              <li><strong>Cadastral PDF:</strong> Export statutory site plans ready for submission to the Lands Commission.</li>
              <li><strong>AutoCAD DXF:</strong> Export CAD drawings with standard survey layer hierarchy.</li>
              <li><strong>High-Res PNG / GeoTIFF:</strong> Export high-resolution raster images with georeferencing.</li>
              <li><strong>CSV & GeoJSON:</strong> Export raw survey coordinate tables and GIS geometry.</li>
            </ul>
          </div>
        </div>
      ),
      actionButton: {
        label: 'Load Python Demo Code',
        icon: <Sparkles className="w-3.5 h-3.5" />,
        onClick: () => {
          onTrySampleCode();
          onClose();
        },
      },
    },
  ], [onClose, onOpenCadastralPlan, onOpenCoordTool, onSwitchToCad, onTrySampleCode]);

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

  // Ensure current step index is within bounds of filtered steps
  const activeStep = filteredSteps[currentStepIndex] || filteredSteps[0] || steps[0];

  if (!isOpen) return null;

  // Minimized Widget Bar
  if (isMinimized) {
    return (
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[100000] bg-slate-900/98 border border-amber-500/70 px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-3 animate-in fade-in zoom-in-95 duration-200">
        <div
          className="flex items-center gap-2 cursor-pointer select-none"
          onClick={() => setIsMinimized(false)}
          title="Click to expand Interactive User Guide"
        >
          <BookOpen className="w-4 h-4 text-amber-400 animate-pulse" />
          <span className="text-xs font-bold text-amber-300">
            Guide: {activeStep.title.split('. ')[1] || activeStep.title}
          </span>
          <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
            {currentStepIndex + 1}/{filteredSteps.length}
          </span>
        </div>
        <div className="flex items-center gap-1 pl-1 border-l border-slate-800">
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

  // Categories list
  const categories: { id: GuideCategory; label: string }[] = [
    { id: 'all', label: 'All Topics (14)' },
    { id: 'cadastral', label: 'Cadastral Plan (A4–A0)' },
    { id: 'cad', label: 'CAD Studio' },
    { id: 'cogo', label: 'COGO & Traverse' },
    { id: 'gis', label: 'Web GIS & Draw' },
    { id: 'data', label: 'Data & Geodesy' },
  ];

  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className={`bg-slate-900 border border-amber-500/60 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ${
          isMaximized
            ? 'w-full h-full max-w-7xl max-h-[96vh]'
            : 'w-full max-w-4xl h-[90vh] max-h-[780px]'
        }`}
      >
        {/* Modal Top Header */}
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between select-none">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-400">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-sm text-white tracking-tight">Interactive User Guide</h2>
                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  v3.1.7
                </span>
                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono text-cyan-300 bg-cyan-500/20 border border-cyan-500/30 hidden sm:inline-block">
                  All Features & Tips
                </span>
              </div>
              <p className="text-[10px] text-slate-400 hidden sm:block">
                Master the full suite of Ghana Grid (EPSG:2136) surveying, CAD drafting, and cadastral site plans.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsMinimized(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Minimize to Corner Pill"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsMaximized(!isMaximized)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer hidden sm:inline-block"
              title={isMaximized ? 'Restore Size' : 'Maximize Window'}
            >
              <Maximize2 className="w-4 h-4" />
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

        {/* Category Pills & Search Filter Bar */}
        <div className="px-4 py-2 bg-slate-950/80 border-b border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2">
          {/* Category Pills */}
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none w-full sm:w-auto py-0.5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setCurrentStepIndex(0);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search features (e.g. A3, Bowditch, Table)..."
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
        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* Left Sidebar Topics List */}
          <div className="w-64 sm:w-72 border-r border-slate-800 bg-slate-950/50 overflow-y-auto flex flex-col shrink-0">
            <div className="p-2 space-y-1">
              {filteredSteps.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500 italic">
                  No features found matching "{searchQuery}".
                </div>
              ) : (
                filteredSteps.map((step, idx) => (
                  <button
                    key={step.id}
                    onClick={() => setCurrentStepIndex(idx)}
                    className={`w-full text-left p-2 rounded-xl transition-all flex items-start gap-2.5 cursor-pointer ${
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
                        {step.title.split('. ')[1] || step.title}
                      </div>
                      <p className="text-[10px] text-slate-400 truncate">
                        {step.summary}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Right Topic Detail View */}
          <div className="flex-1 flex flex-col overflow-hidden bg-slate-900/40">
            {/* Step Header */}
            <div className="p-4 border-b border-slate-800/80 bg-slate-950/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-slate-800 border border-slate-700/80 shadow-inner">
                  {activeStep.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Step {currentStepIndex + 1} of {filteredSteps.length}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      {activeStep.categoryLabel}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-white mt-0.5">
                    {activeStep.title}
                  </h3>
                </div>
              </div>

              {/* Action Button if Available */}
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

            {/* Step Content Body */}
            <div className="flex-1 p-4 sm:p-6 overflow-y-auto max-h-[60vh]">
              {activeStep.content}

              {/* Action Button for mobile / bottom */}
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
        <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between select-none">
          <button
            onClick={() => setCurrentStepIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentStepIndex === 0}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          {/* Step indicator pills */}
          <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto max-w-md py-1">
            {filteredSteps.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentStepIndex(idx)}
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
                onClick={() =>
                  setCurrentStepIndex((prev) => Math.min(filteredSteps.length - 1, prev + 1))
                }
                className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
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
