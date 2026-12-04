# MapForge & Cadastral Studio 🗺️📐

**The Professional Web GIS & Cadastral Surveying CAD Studio — with Seamless Ghana Grid (EPSG:2136), Surveyor COGO Suite, Bowditch Traverse Adjustment, AutoCAD DXF Interoperability, Advanced CAD OSNAP Tools, and Statutory Lands Commission Site Plan Generator**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/badge/Version-3.3.6-emerald.svg)](https://github.com/life2allsofts/MapForge)
[![Tests](https://img.shields.io/badge/Tests-Vitest_Verified-brightgreen.svg)](https://github.com/life2allsofts/MapForge)
[![React](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Leaflet](https://img.shields.io/badge/Leaflet-GIS_Mapping-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Proj4js](https://img.shields.io/badge/Proj4js-Ghana_Grid-0055FF?style=for-the-badge)](https://github.com/proj4js/proj4js)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)

> 🎓 **Research-Backed**: Built on peer-reviewed research by **Isaac Tetteh-Apotey** (*Geomatics Engineer & Software Developer, GhIS Member*), DOI: **[10.5281/zenodo.18133088](https://zenodo.org/doi/10.5281/zenodo.18133088)**.
> 📖 **Technical Specification**: For full system architecture diagrams, file guides, and testing details, see **[`doc/Design-And-Testing.md`](./doc/Design-And-Testing.md)**.

---

## 📋 Table of Contents

- [Overview](#-overview)
- [What's New in Version 3.3.6](#-whats-new-in-version-336)
- [What's New in Version 3.3.5](#-whats-new-in-version-335)
- [What's New in Version 3.3.4](#-whats-new-in-version-334)
- [What's New in Version 3.3.3](#-whats-new-in-version-333)
- [What's New in Version 3.3.2](#-whats-new-in-version-332)
- [What's New in Version 3.3.0](#-whats-new-in-version-330)
- [What's New in Version 3.2.9](#-whats-new-in-version-329)
- [What's New in Version 3.2.8](#-whats-new-in-version-328)
- [What's New in Version 3.2.7](#-whats-new-in-version-327)
- [What's New in Version 3.2.6](#-whats-new-in-version-326)
- [What's New in Version 3.2.5](#-whats-new-in-version-325)
- [What's New in Version 3.2.4](#-whats-new-in-version-324)
- [What's New in Version 3.2.3](#-whats-new-in-version-323)
- [What's New in Version 3.2.2](#-whats-new-in-version-322)
- [What's New in Version 3.2.1](#-whats-new-in-version-321)
- [What's New in Version 3.2.0](#-whats-new-in-version-320)
- [What's New in Version 3.1.9](#-whats-new-in-version-319)
- [What's New in Version 3.1.8](#-whats-new-in-version-318)
- [What's New in Version 3.1.7](#-whats-new-in-version-317)
- [What's New in Version 3.1.6](#-whats-new-in-version-316)
- [What's New in Version 3.1.5](#-whats-new-in-version-315)
- [What's New in Version 3.1.4](#-whats-new-in-version-314)
- [Statutory Cadastral Site Plan Studio (A4–A0 & Scale Grid Controls)](#-statutory-cadastral-site-plan-studio-a4a0--scale-grid-controls)
- [Dual Grid Overlays (EPSG:2136 & WGS84)](#-dual-grid-overlays-epsg2136--wgs84)
- [Research & Standards](#-research--standards)
- [How to Run Locally & Execute Tests](#-how-to-run-locally--execute-tests)
- [Export Formats](#-export-formats)
- [License & Citation](#-license--citation)

---

## 🎯 Overview

**MapForge** bridges the desktop-mobile and GIS-CAD divide for geomatics engineers, licensed surveyors, cartographers, and land administrators. It brings desktop-caliber CAD surveying workflows directly into a fast, modern browser interface while preserving statutory compliance with the **Survey and Mapping Division of the Lands Commission (Ghana)** and standard CAD tools (AutoCAD, Civil 3D, QGIS, Carlson Survey).

---

## 📐 What's New in Version 3.3.6

1. **Lands Commission 500 ft Centralization Rounding & Truncated Index Grid Lines**:
   - **Fixed 500 ft Snapping During Centralization**: When a parcel does not sit centered within four standard `1,000 ft` grid lines, auto-centralization rounds grid bounds to fixed **500 ft multiples** (e.g. `901500–902500 E` and `218500–219500 N`) rather than irregular `100 ft` increments.
   - **Intermediate Index Grid Capture Without Cross-Plot Crossing**: Automatically captures intermediate `1,000 ft` index grid lines and values (such as `902000 E` and `219000 N`) inside `truncatedEastings` and `truncatedNorthings` while keeping base `1×1` (A4) cell counts intact. Truncated perimeter stubs are strictly clamped outside plot extents (`20 ft` clearance) so index grid lines **never cross through the parcel**.
   - **Configurable Modes**: Choose between **Auto (500ft Shift)**, **Always Show**, or **Off** in the Grid Setup tab.

2. **Switchable Grid Line Styles (`Full-to-Border Trimmed` vs. `Edge Ticks`)**:
   - **Full-to-Border Trimmed (`border_trimmed` — Lands Commission Recommended)**: Grid lines extend all the way to the sheet inner borders (header bottom, footer top, and left/right inner sheet margins) via live `ResizeObserver` border measurement and are cleanly trimmed/gapped around centered `${e} E` and `${n} N` coordinate labels using `computeTrimmedSegments1D`.
   - **Edge Ticks (`edge_ticks` — Classic)**: Preserves the classic edge-stop style where grid lines terminate at the neatline boundary with coordinate values placed outside the grid edge.
   - Switchable in both the **Grid Setup** tab and the **AutoCAD Export Studio (DWG / DXF)** dialog.

3. **Standardized True North Arrow Reference Meridian Caption**:
   - Updated the default Reference Meridian text to the Lands Commission format:
     ```text
     Bearings referred to
     Meridian 1° West
     National Grid
     ```
   - Added a multi-line `<textarea>` Reference Meridian editor in **Titles & Info** and automatic upper-left margin clearance above intermediate truncated `N` grid labels in both SVG preview and CAD exports.

4. **960 ft Auto-Wrapping Plan Data Table, 8-Way Resizing & Clean PNG Export**:
   - **Strict 960 ft Grid-Inset Width**: Plan Data Table width in DXF/DWG exports is bounded to **960 ft** (leaving **20 ft** clearances on the left and right inside a `1,000 ft` grid interval), with automatic multi-line word wrapping across columns and a configurable text height selector (default **10**) in the DXF Export Dialog.
   - **8-Way Interactive Resizing & Clean PNGs**: Plan Data Table can be dragged horizontally/vertically and resized from any of 8 handles (corners + edges) with auto-wrapping table cells. Interactive selection borders and resize handles are marked `.no-print` and hidden until selected so generated PNG exports have zero blue edge artifacts.
   - **Control Point Always on Row 1**: Selecting a point as Control Point in CSV import or configuration automatically populates `Control Point → First Corner` on the first row of the Plan Data Table.

5. **AutoCAD AC1015 Text Serialization, `_Layout` Fix & Default CAD Grid Export**:
   - **Guaranteed All-Text Export & Valid AutoCAD AC1015 Structure**: Resolved missing `MTEXT` text entities (headers, plan data table, footer, corner IDs, grid coordinates), fixed group `330` table owner handles in `AC1015` DXF output, and normalized Vite/esbuild-prefixed `_Layout` subclass names (`ensureAcadClassNamesNormalized`) so AutoCAD imports files cleanly without `_Layout is not a DXF subclass` errors.
   - **Grid Export Defaults**: **Ghana Grid Net Lines & Crosshairs** and **Neatline Grid Coordinate Numbers** are checked by default in the DXF/DWG Export Dialog.

6. **Automatic Paper-Size Layout Scaling (`A4` – `A0`)**:
   - A4 base dimensions (`2,253 ft × 1,534 ft`) remain tailored to single-cell A4 framing and scale automatically across `A3` (`2×`), `A2` (`3×`), `A1` (`5×`), and `A0` (`7×`) according to Easting/Northing grid cell counts and sheet orientation, while remaining customizable in Settings.

---

## 📐 What's New in Version 3.3.5

1. **Plan Data Table Default Text Height (10) & Auto Text Wrap**:
   - Standardized Plan Data Table text height to **10** with dynamic column expansion and automatic word wrapping whenever longer station names or coordinates exceed cell width.
2. **True North Arrow Centration & Statutory CORS Footnote**:
   - Centered the North Arrow inside the `236 ft` left neatline gap (`118 ft` from eastings grid line) and added the editable `NB: COORDINATES ARE BASED ON NEW CORS` statutory footnote directly above the certification footer on both sheet preview and CAD exports.

---

## 📐 What's New in Version 3.3.4

1. **Whole Circle Bearing (`056°01'`) & Distance Precision Defaults**:
   - Set statutory Whole Circle Bearing formatting to degrees and minutes without decimals (`056°01'`) by default alongside DM-with-decimals and DMS options, with distance formatting defaulting to `1` decimal place (`0–4 dp` configurable).
2. **CAD Placement Controls & Diagram of Survey Statutory Notice**:
   - Added custom Table and North Arrow placement selectors in the AutoCAD Export Dialog and enforced the statutory `NOT DRAWN TO SCALE` notice along the Diagram of Survey bottom neatline border.

---

## 📐 What's New in Version 3.3.3

1. **Site Plan Layout Dimensions (2,253 ft by 1,534 ft)**:
   - **Statutory Default Dimensions**: The Site Plan layout frame is configured by default with a ground length of **2,253 feet** and width of **1,534 feet** for A4 framing, scaling proportionally on larger sheets.
   - **Configurable in Settings & Grid Setup**: Dedicated input controls in both the **Settings** view and **Grid Setup** tab allow surveyors to adjust layout length and width freely (with 1-click presets such as 2,253 ft, 2,500 ft, 3,000 ft, and 1,500 ft for length, and 1,534 ft, 1,800 ft, 2,000 ft, and 1,200 ft for width).

2. **Default Plan Data Table Within Two 1,000 ft Grid Lines & Plot Position**:
   - **Enclosed Within Two Grid Lines**: The Plan Data Table is kept by default within two grid lines that are **1,000 feet apart** (standard Ghanaian Lands Commission grid interval).
   - **Plot Positioned Below Table Within Grid**: The parcel plot is positioned below the table within the statutory grid lines, ensuring the table never collides with boundary edges or parcel corner beacons.

3. **100% Synchronized AutoCAD DXF & DWG Export Dimensions & Position**:
   - **Identical Layout Extents**: Exported AutoCAD DXF and native binary DWG files match sheet layout dimensions and table framing.
   - **Matching Table & Plot Layout**: The schedule data table in exported DXF/DWG files has the exact same dimensions and position within the two 1,000 ft grid lines with the plot below it.

4. **Default Text Heights (Grid: 20, Corner Labels: 10) & Double-Click Adjustment**:
   - **Statutory Default Text Heights**: Grid coordinate value text height is **20** by default, and plot corner beacon labels text height is **10** by default (in survey feet / CAD drafting units).
   - **Interactive Double-Click Text Height Editor**: Double-clicking any coordinate text (Easting/Northing) or plot corner label on the canvas opens a dedicated text height adjustment modal with steppers, sliders, and quick presets, updating both the live canvas and DXF/DWG exports simultaneously.

---

## 📐 What's New in Version 3.3.2

1. **Fully Adjustable Corner-Pull Plan Data Table on Site Plan**:
   - **Interactive 4-Corner Pull Resizing**: The Plan Data Table on the Statutory Cadastral Site Plan now features interactive corner handles on all 4 corners (top-right, top-left, bottom-right, and bottom-left) with distinct resize cursors (`nesw-resize` / `nwse-resize`).
   - **Top-Right & Any Corner Adjustment**: Clicking and dragging the top-right corner or any corner dynamically adjusts the table width and scale factor with zero coordinate jumping.
   - **Automatic Proportional Text Height & Figures Adjustment**: As the table is pulled or reduced in size, the text heights of the coordinates (`Northings (X)`, `Eastings (Y)`), bearings (`Deg. Min. Sec.`), distances (`Feet`), beacon names (`Beacon From`, `Beacon To`), and custom schedule rows/columns scale proportionally (from 3.2px to 14px font size with responsive line-heights and cell padding). Figures remain crisp, single-line formatted, and cleanly aligned without line-wrapping breaks.
   - **Fitting Within Two 1,000 ft Grids**: Specifically optimized to fit neatly in tight positions on cadastral sheets, such as within two Ghanaian 1,000 ft grid intervals (~200px – 330px width). When scaled down, row heights and cell padding automatically contract so the table occupies minimal sheet footprint while preserving official legibility.
   - **Live Dimension & Scaling Feedback Badge**: During corner pulling, a high-contrast HUD badge displays real-time dimensions: `Width (px)`, `Scale (%)`, and `Text Height (px)`, with a highlighted indicator when the table reaches standard 2-grid interval dimensions (`⚡ Fits 2 Grids (1,000 ft)`).
   - **1-Click 2-Grid Snap Preset**: A dedicated `2-Grid Fit` button in the table toolbar enables instant 1-click snapping to the standard two-grid Ghanaian Lands Commission interval.

---

## 🚀 What's New in Version 3.3.0

1. **Statutory Lands Commission Site Plan Generator as Primary Application**:
   - **Primary vs. Secondary Architecture**: The **Statutory Lands Commission Site Plan Generator** is established as the primary use of the application, while Web GIS mapping, Surveyor COGO Suite, and Cadastral Studio CAD are secondary tools.
   - **Shows First on Launch**: The application launches directly into the Statutory Lands Commission Site Plan Generator environment with the Site Plan Generator window and interactive user guide greeting every user.
   - **Header Workspace Switcher**: Features `Site Plan Generator | GIS Map | Cadastral Studio` prominently on the top navigation bar with active mode indication.

2. **Interactive Startup User Guide with "Do Not Show Again" Preference**:
   - **Dual Purpose Guide**: Greets users on launch and explains the two uses of the app:
     - **Primary Use**: Statutory Lands Commission Site Plan Generator (Ghana Grid EPSG:2136 Golden West Gold Coast Feet, 4-grid interval graticule, cadastral boundary schedules, licensed surveyor certificates, approved seals, and diagram of survey).
     - **Secondary Use**: Professional Web GIS & Cadastral Surveying CAD Studio (Satellite basemaps, Surveyor COGO suite, Bowditch traverse adjustments, AutoCAD DXF/DWG interoperability, and CAD OSNAP engine).
   - **Startup Toggle**: Includes a persistent `Do not show again on startup` toggle stored in `localStorage` (`mapforge_hide_guide_on_startup`) so experienced surveyors can bypass the walkthrough, while retaining 1-click access via the **Guide** button in the header.

3. **Dedicated Site Plan Generator Launcher & Window**:
   - **Multi-Source Coordinate Input**: Dedicated modal window offering three distinct workflow pathways:
     - **1. Import CSV File**: Requires format strictly in `Northings, Eastings, Label` (e.g. `390532.20, 1311436.47, SGGA B1258/26/1`). Supports comma, tab, space, or semicolon separated values with drag-and-drop file upload, direct text paste, and 1-click sample dataset loading.
     - **2. Enter Coordinates Manually**: High-precision editable table with dedicated columns for `Northings (ft)`, `Eastings (ft)`, and `Corner Label`. Includes dynamic row addition/deletion, multi-line paste parser, and regional pillar prefix stamper (`SGGA B1258/26`, `SGGA.C3335/26`, `SGA 105/26`).
     - **3. Area Polygon Tool (GIS Map)**: Connected workflow for delineating parcel boundaries over satellite imagery.
   - **Direct Sheet Configuration**: Select target Paper Size (`A4`, `A3`, `A2`, `A1`, `A0`) and Scale Ratio (`1:1,250`, `1:2,500`, `1:5,000`, `1:10,000`) before generating.

4. **Separated from GIS Map but Connected via Area Polygon Tool**:
   - **Clean Separation**: The Site Plan Generator operates independently of the Leaflet GIS Map for distraction-free cadastral drafting.
   - **Seamless Connection**: Clicking **Area Polygon Tool** immediately switches the workspace to the GIS Map and arms the polygon tool. Delineating parcel corners on satellite imagery and clicking **Generate Cadastral Plan** automatically converts vertices into Ghana Grid coordinates and opens the Statutory Site Plan Sheet.

---

## 🚀 What's New in Version 3.2.9

1. **Regional Number Replacement & Corner Labels Editor (Details Tab)**:
   - **Regional Number Standardization**: In official Ghanaian Cadastral plans (e.g. for corner beacon `SGGA B1258/26/1`), `SGGA B1258/26` represents the statutory Regional Number (Pillar Prefix).
   - **One-Click Batch Replacement**: Dedicated **Regional Number & Beacon Labels** card in the Details tab with real-time text input, statutory presets (`SGGA B1258/26`, `SGGA.C3335/26`, `SGGA G4250/24`, `SGA 105/26`), and a 1-click **Apply to All** button that dynamically updates all beacon names while preserving corner numbering.
   - **Editable Corner Labels from CSV & Polygon Area Tool**: Direct editing interface for individual beacon labels imported from CSV files or drafted with the Polygon Area Tool. Changes update instantly across the Site Plan, Plan Data Schedule, Diagram of Survey, and AutoCAD DXF/DWG exports.

2. **Interactive & Movable Diagram of Survey Elements**:
   - **Movable Control Station Base**: Click and drag the Control Point base in any direction. All radiation rays move dynamically along with the base of the control station while the parcel remains stationary, eliminating ray overlap and obstruction of the closure check line when oriented along similar azimuth lines.
   - **Independently Draggable Parcel & Labels**: Parcel polygon, corner beacon labels, closure station, and station callouts are all independently movable with visual grab cursors and generous hit-testing areas.
   - **One-Click Position Reset**: Built-in reset action restores default mathematical layout orientation at any time.

3. **Statutory Outward Site Plan Corner Label Alignment**:
   - **Default Radial Offset**: Corner beacon labels on the site plan canvas are automatically positioned with a default radial offset distance equal to the text height (`10px`).
   - **Non-Intruding Geometry**: Dynamic text anchor (`start`/`middle`/`end`) and baseline (`hanging`/`central`/`alphabetic`) positioning oriented outward from the parcel centroid guarantees corner labels never enter the parcel interior.
   - **Leader Line Support**: Automatic leader lines connect dragged labels back to their respective anchor beacons for custom drafting adjustments.

4. **Parcel Boundary Line Styles & Statutory Inset Edging (Pink/Red Ribbon)**:
   - **Boundary Line Styles**: Connect parcel corners with **Normal (Solid)**, statutory **Peg & Dot** (`peg 7.5, gap 2.5, dot 1.8, gap 2.5`), or **Dashed** line styles.
   - **Statutory Ink Colors**: Boundary line defaults to **Black (`#000000`)**, and the statutory edge defaults to **Red (`#ef4444`)**.
   - **Inward Offset Ribbon**: Edge line is generated by computing an inward offset polygon inset into the plot interior, producing the traditional statutory pink/red edged ribbon boundary with adjustable offset distance.

5. **Expanded Test Suite (59 Passing Tests)**:
   - Unit tests covering regional number parsing and batch formatting, inward offset polygon bisector math, and independent movement of control point and parcel geometry.

---

## 🚀 What's New in Version 3.2.8

1. **Selective AutoCAD DXF & Native DWG Layer Export with Clean Zoom-to-Fit**:
   - Layer selection modal allows toggling Layout Border, Plan Data Table, North Arrow, Beacons, Diagram of Survey, and Control Points prior to export.
   - Distant control stations (SGS pillars) are *excluded by default* so AutoCAD `ZOOM EXTENTS` immediately frames the parcel rather than zooming out to distant geodetic stations miles away.
2. **Column 1 Licensed Surveyor Certification Multi-Line Word-Wrapping**:
   - Strict horizontal column bounds prevent text collision between Column 1 certification, Column 2 seal, and Column 3 approvals.

---

## 🚀 What's New in Version 3.2.7

1. **Diagram of Survey (Not to Scale) with Radiation and Double-Arrow Closure Rays**:
   - **Direct Generation from CSV & Polygon Area Tool**: Automatically or manually generate standard Ghanaian Cadastral **Diagram of Survey (Not to Scale)** when importing survey CSV files or drawing parcels with the Polygon Area Tool.
   - **Control Station Radiation Rays**: Precision radiation rays extend from the Control Station (Base / Radiation Origin) to every plot corner beacon, labeled with statutory Whole Circle Bearings (DMS) and ground distance in survey feet.
   - **Closure Check Ray with Double Arrows**: True closure check ray from the control station to the closure check station featuring official **double arrowheads** (`<<` / `>>`), bearing, and distance in feet.
   - **True Geographic Approximation & Orientation**: Control station, closure station, and parcel are plotted according to their approximate real-world directions and relative angles.
   - **Interactive Selection or Coordinate Imputation**: Impute or override Control and Closure coordinates (Northing X & Easting Y in feet) or select from imported point lists.
   - **Three Flexible View Modes**: Toggle seamlessly between **Site Plan Only**, **Diagram of Survey (Not to Scale)**, and **Side-by-Side (Plan + Diagram)**.
   - **Full AutoCAD DXF & Native DWG Interoperability**: Includes dedicated `DIAGRAM_OF_SURVEY` CAD layer with radiation lines, closure double arrows, neatline, and station callouts.

2. **Statutory Licensed Surveyor & Approval Footer Column Alignment**:
   - **Approved Section Precision Hierarchy**: Formatted Approved Section according to standard Lands Commission specifications:
     ```text
     .......................................
     Regional Surveyor, GAR
     For Director of Surveys
     ```
     With `GAR` (or selected regional code) placed directly beside `Regional Surveyor` on the same line, and `For Director of Surveys` capitalized per word (Title Case, not all caps).
   - **Zero Column Overlap in CAD (DXF & DWG)**: Strict column horizontal bounding (`fCol1Right`, `fCol2Right`, `footerRight`) with dynamically computed text scaling and center/right alignment points prevents any text or line overlap across the three statutory footer columns.

3. **Expanded Test Suite (56 Passing Tests)**:
   - Added automated tests verifying Diagram of Survey layout computations, radiation ray bearings and ground distances, and closure ray generation.

---

## 🚀 What's New in Version 3.2.6

1. **Standard Windows Application Top-Right Close Button & Clean Window Header**:
   - Pinned Windows-standard close button (`hover:bg-red-600 hover:text-white`) located strictly at the top-right corner of the Cadastral Plan Generator dialog.
   - Separated from the quick action toolbar icons (`Import CSV`, `Guide`, `Print`, `DXF`, `DWG`, `PNG`), eliminating visual crowding and ensuring the close action is immediately recognizable.
   - Two-tier header design: Tier 1 houses the application title bar, version badge (`v3.2.6`), coordinate system badge (`EPSG:2136`), and Windows close button; Tier 2 hosts the tool ribbon, undo/redo/lock controls, canvas paper size selector, view navigation tabs, and export tools.
   - Native `Escape` keyboard shortcut closes the dialog window cleanly when not in active spatial measurement inquiry mode.

2. **Statutory 3-Column Footer Non-Overlapping DWG & DXF Placement**:
   - **Column 1 (Licensed Surveyor Declaration)**: Formatted into exact 5 statutory bounded lines matching Lands Commission standards and reference image (`I, [SURVEYOR NAME], licensed surveyor,` / `certify that this plan is faithfully and correctly` / `executed and accurately shows the land` / `within the limits of the description given` / `to me by my client.`). Positioned bottom-left `Date.[date]` and bottom-right signature block (`...................................` above `LICENSED SURVEYOR NO; [licenseNo]`), strictly terminating well before `fCol1Right`.
   - **Column 2 (Approved Seal)**: Clear physical stamping box with centered `APPROVED SEAL` title.
   - **Column 3 (Approved Section)**: Clean statutory hierarchy featuring dotted signature line `.......................................`, `Regional Surveyor, GAR` (regional code placed beside Regional Surveyor on the same line), and `For Director of Surveys` in title case (capitalize each word, not all caps).
   - **Native AutoCAD Binary DWG Alignment Point Fix (`alignmentPoint`)**: Resolved bug in binary DWG exports (`@node-projects/acad-ts`) where `alignmentPoint` was unassigned for centered and right-aligned entities, causing AutoCAD to default to left-alignment at `insertPoint` and bleed across adjacent columns. Setting `txt.alignmentPoint = new XYZ(x, y, 0)` guarantees perfect right-alignment for signature/license lines and center-alignment for seals and approval titles.

3. **Statutory 1,000 ft Cadastral Grid Interval Standardization & Paper Multi-Cell Auto-Framing**:
   - Standardized Ghanaian default statutory grid interval across all cadastral scales to 1,000 ft (`getGridIntervalForScale`).
   - Enhanced `computeGridBoundsForPaperAndScale` to respect paper format cell counts (A4 = 1×1 cell, A3 = 2×2 cells, A2 = 3×3 cells, A1 = 5×5 cells, A0 = 7×7 cells) with symmetric multi-cell framing around plot extents.
   - Resilient fallback in `getGridLinesForPaperSize` ensuring automatic calculation even when coordinate boundary overrides are omitted.

4. **Automated Test Suite Expansion (55 Passing Tests)**:
   - Full Vitest suite passing with updated tests verifying non-overlapping footer DXF/DWG layout, binary DWG buffer generation, and statutory 1,000 ft grid intervals.

### Key Highlights
- 📐 **Dedicated Cadastral Studio CAD Workspace**: Vector CAD stage with grid snaps (1,000 ft / 500 ft / 100 ft), vertex snapping, distance measuring, movable beacons, rubber-band polylines, and pan/zoom navigation.
- 🧰 **Advanced CAD Tooling & OSNAP**: Move, Copy, Rotate, Trim, Extend, Offset/Setbacks, Split, Join, plus Object Snaps (Endpoint 🟩, Midpoint 🔺, Intersection ❌, Polar Tracking 🔶 at $15^\circ/30^\circ/45^\circ/90^\circ$).
- 🧭 **Surveyor COGO Suite**: Forward traverse radiation ($dE = \text{Dist} \cdot \sin(\theta)$, $dN = \text{Dist} \cdot \cos(\theta)$), inverse bearing and distance with back-bearings, Bowditch compass rule traverse adjustment, 50 ft statutory road setbacks, and parcel subdivisions.
- 💾 **Bidirectional AutoCAD DXF Interoperability**: Export and import standard AutoCAD R12 ASCII DXF files with structured layers (`SURVEY_BOUNDARY`, `BEACONS`, `BEACON_LABELS`, `BEARINGS_DISTANCES`, `GRID_NET`, `SETBACKS_BUFFERS`).
- ⛰️ **Elevation Profile Generator**: Cross-sectional terrain profiles along boundary transects with chainage stations (`0+00`, `1+50`), slope gradients (%), and min/max elevation deltas.
- 📜 **Lands Commission Statutory Site Plan Studio (A4–A0)**: Standard site plans with scale selector ($1:1,250$ to $1:100,000$), dynamic grid interval calculation ($2,000\text{ ft}$, $1,000\text{ ft}$, $500\text{ ft}$, $250\text{ ft}$, $100\text{ ft}$), custom starting/ending Eastings and Northings, auto-centralization, movable True North arrow, movable boundary data table with custom distance/bearing precision, scale bar, and editable surveyor marginalia.
- 🎯 **Interactive Building Corner Coordinate Extraction**: Instant point-and-click probing of building corners on the map to extract high-precision Ghana National Grid (EPSG:2136) Eastings/Northings (in survey feet and meters) and WGS84 coordinates, with 1-click clipboard copying and direct `+ Add to Dataset` point integration.
- 🔍 **Ghana Town & Locality Geocoding Search (`MapSearchBar`)**: Instant geocoding and smooth bounding-box zoom for Ghanaian towns and communities (Tema, Mankessim, Dawhenya, Dodowa, Accra, Kumasi, Prampram, Aburi, etc.) with animated coordinate pins and recent search history.
- 📏 **Live Building & Parcel Area Measurement Tool**: Point-to-point corner placement with real-time HUD computing Acres, Sq Ft, Sq Meters, Hectares, Perches, and Perimeter in Feet & Meters with complete Undo/Redo (`Ctrl+Z` / `Ctrl+Y`) and Save Polygon actions.
- 🛣️ **Road Reservation & Right-of-Way System (v3.2.2)**: Define statutory roadways along any parcel boundary with per-side custom widths, inner/outer offsets, auto-offset parallel lines, deeded area deductions, and export to AutoCAD DXF `ROADS` layer.
- 🔄 **Real-Time Auto-Save & Session Recovery (v3.2.1)**: Instant workspace persistence to `localStorage` preventing data loss across accidental browser refreshes.
- 💻 **Surveyor CLI Terminal**: Resizable, floating command console for radiating points, executing traverse adjustments, and computing inverse bearings.

---

## 🚀 What's New in Version 3.2.2

1. **Lands Commission Statutory Road Reservation & Right-of-Way System**:
   - **Transparent Road Corridor (No Color Fill)**: In compliance with Lands Commission cartographic policy, roads are drawn with no color fill, establishing a clean statutory line and open space between the plot side and the parallel road line.
   - **Lands Commission Labeling Standards**:
     - **Proposed Roads**: Drafted as clean parallel lines and space with **no text label**. Eliminates unsolicited generic placeholders such as "ACCESS ROAD - 50 feet road".
     - **Urban Roads**: Surveyors can label urban roads with their gazetted name (e.g., "ACCRA - TEMA MOTORWAY", "HIGH STREET").
     - **Live Label Management**: Full capabilities to update, edit, or delete/clear road labels in real time.
   - **Road Continuity & Corner Extensions**:
     - **Ends at Plot Boundary (0 ft)**: Road boundary lines terminate flush with parcel corner beacons.
     - **Continuous Road Extension**: Extend road ends by a specified distance (e.g., 20 ft, 30 ft, 50 ft, 100 ft) past the parcel corners to indicate ongoing public roadways. Supports asymmetric start/end extensions.
   - **Per-Side Custom Road Widths**: Define independent road reservation widths on any parcel side with quick-step adjustments (+5 / -5 ft), preset widths (50 ft, 100 ft, 30 ft, 15 ft, 10 ft), and direct numerical entry.
   - **Inner vs. Outer Offset Logic**:
     - **Inner (Right-of-Way)**: Road area sits inside parcel boundaries and is automatically deducted from gross parcel acreage to establish statutory Net Deeded Area.
     - **Outer (Adjacent Road Frontage)**: Road sits outside parcel boundaries as public access frontage without altering title parcel area.
   - **Vector Mathematics Engine**:
     - Calculates edge unit vectors $\vec{u} = \frac{\Delta E}{\text{Dist}}\hat{i} + \frac{\Delta N}{\text{Dist}}\hat{j}$ and perpendicular normal vectors $\vec{n} = (\mp \frac{\Delta N}{\text{Dist}}, \pm \frac{\Delta E}{\text{Dist}})$.
     - Automatically generates parallel offset limit lines matching the parcel edge length or extended continuous length, and offset corner coordinates ($P_1' = P_1 + \text{width} \cdot \vec{n}$, $P_2' = P_2 + \text{width} \cdot \vec{n}$).
     - Optional dashed centerlines at $\frac{\text{width}}{2}$.
   - **Interactive Tab & Editor (`RoadReservationEditor.tsx`)**:
     - Dedicated **Roads** tab in the Cadastral Plan Studio modal with statutory preset buttons: **Access Road (50 ft)**, **Main Road (100 ft)**, **Service Road (30 ft)**, **Footpath (10 ft)**, and **Drainage Reserve (15 ft)**.
     - Live classification toggle between **Proposed Road (No Label)** and **Urban Road (Named)**, live label editing and "Delete Label" button, and road extension controls.
   - **Live Net Area Breakdown**:
     - Instant computation of Gross Area, Total Road Area (Inner vs Outer), and Net Deeded Area in Acres, Hectares, Sq Metres, and Sq Feet.
     - Title header on the Cadastral Plan dynamically reflects Net Deeded Area when inner roads are active.
   - **Vector SVG & High-DPI Canvas Rendering (`CadastralMapCanvas.tsx`)**:
     - Renders clean parallel road lines with no color fill, extended continuous endpoints, and upright urban road text labels.
   - **AutoCAD DXF Dedicated `ROADS` Layer (`cadastralDxf.ts`)**:
     - Exports road reservations to a dedicated `ROADS` layer in AutoCAD R12 DXF format, including continuous parallel offset lines with extended endpoints, optional centerlines, and upright text labels.
   - **Comprehensive Automated Test Suite (`tests/roadReservation.test.ts`)**:
     - 10 unit tests verifying vector geometry, perpendicular offset normals, continuous corner extensions, flush terminations, Lands Commission labeling logic, transparent fills, and area deductions (bringing total passing test suite to 54 tests).

---

## 🚀 What's New in Version 3.2.1

1. **Real-Time Auto-Save & Session Recovery Engine (`autoSaveManager.ts`)**:
   - Automatically and seamlessly persists full workspace state to `localStorage` (active dataset, beacons, lines, cadastral plan configuration, road reservations, workspace mode, and drawing tools).
   - Accidental page refreshes, tab closures, or browser restarts restore exact user work instantly with zero data loss.
   - Active status indicator in header: `<Auto-Save Active (v3.2.2)>`.
2. **Clean Default GIS Map View**:
   - Both Ghana Grid (EPSG:2136) and Geographic Grid (WGS84) lines and numeric labels on the Web GIS map are **OFF by default**, keeping satellite and street basemaps clean and uncluttered. Surveyors can toggle them on as needed via the Overlays menu.

---

## 🚀 What's New in Version 3.2.0

1. **Cadastral Plan Sheet DXF Export with Layered Grid Controls**:
   - Complete statutory Cadastral Plan Sheet layout exported to standard AutoCAD ASCII DXF (AC1009 / R12-2000).
   - Includes master borders, title headers, parcel boundary polylines, coordinate schedule table, and certification block.
   - Grid lines and coordinate annotations placed on dedicated CAD layers (`GRID_LINES`, `GRID_LABELS`), turned OFF by default for modern clean drafting.

---

## 🚀 What's New in Version 3.1.9

1. **Movable Spatial UI & Drag-and-Drop Floating HUDs**:
   - **Interactive User Guide**: Freely movable anywhere across the screen via header drag handle with persistent position memory and 1-click position reset.
   - **Coordinate Extraction HUD**: Movable drag handle to prevent obscuring parcel corners during field probing.
   - **Area Measurement HUD**: Movable live perimeter and acreage calculation card.
   - **Movable Menu Bar**: Reorder top navigation items or float the entire toolbar anywhere on screen.

---

## 🚀 What's New in Version 3.1.8

1. **Ghana Town & Locality Geocoding Search (`MapSearchBar`)**:
   - Integrated OpenStreetMap Nominatim geocoding engine with Ghana boundary restriction (`countrycodes: 'gh'`), debouncing, and rate-limiting safeguards.
   - Built-in indexed catalogue of major Ghanaian surveying hubs (Tema, Mankessim, Dawhenya, Dodowa, Accra, Kumasi, Prampram, Aburi, Kasoa, Cape Coast, Takoradi, Tamale, etc.) for instant zero-latency suggestions and bounding-box framing.
   - Animated drop-pin marker displaying the locality name badge and live **Ghana National Grid (EPSG:2136)** Easting & Northing coordinates in survey feet.
   - Automatic removal after 12 seconds or upon clicking the marker.
   - Quick-access popular town chips and `localStorage` recent search history.
   - Integrated "My Location" GPS button utilizing browser geolocation.
2. **Crash Fix on "Save and View in Cadastral Canvas"**:
   - Resolved the `TypeError` crash occurring when transitioning from the 4-corner coordinate extraction tool into the Cadastral Plan Canvas.
   - Normalized dataset schema generation to always provide valid `metadata` and calculate `perimeterFt`.
3. **React Application Error Boundary (`ErrorBoundary.tsx`)**:
   - Added top-level application error trapping to catch any unexpected runtime exceptions gracefully, providing diagnostic details and a 1-click recovery button rather than a blank screen.
4. **Universal v3.1.8 Version Synchronization**:
   - Synchronized all package manifests, UI headers, drawer specs, user guides, terminal startup banners, and documentation to version `v3.1.8`.

---

## 🚀 What's New in Version 3.1.7

1. **Z-Index & Stacking Layer Hierarchy Fix (Enquiry Menu)**:
   - Fixed the issue where clicking the Inquiry dropdown menu caused the list to hide underneath the secondary navigation bar.
   - Assigned an explicit stacking context hierarchy (`Header z-50` > `Top Navigation Bar z-30` > `Dropdown z-[100]`), ensuring the first and all subsequent menu list items always float unobstructed on top of the navigation bar and map canvas.
2. **Mobile Header & Navigation Bar Redesign**:
   - Eliminated header overcrowding on mobile screens by removing redundant duplicate buttons (Export, User Guide, Dark Mode, Forge, and duplicate Inquiry triggers) that previously caused horizontal clipping and pushed the top-right Settings menu off-screen.
   - The top-right Settings & Version hamburger menu is now firmly anchored and 100% visible across all mobile device screen widths.
3. **Consolidated Drawer Menu Lists (Left & Right Drawers)**:
   - Relocated tools and view controls into organized drawer lists to keep the main header and navigation bars clean and lightweight.
   - **Left Menu Drawer (`LeftMenuDrawer`)**: Includes the complete **Spatial Inquiry & COGO Suite** (Coordinate Extraction Tool, Area Calculation Tool, Distance & Bearing Inverse, COGO Radiation, Ghana Grid Converter), Data Sources & Import Formats, and Workspace Actions (New Project, Top Menu Bar Toggle, Theme Switcher).
   - **Right Menu Drawer (`RightMenuDrawer`)**: Houses comprehensive Application Specs (v3.1.7 Cadastral Edition, Isaac Tetteh-Apotey attribution, Gold Coast foot constant, DOI citation copy), the full Tools Directory, and Platform Settings (Basemaps, Color Palette, Dark/Light Mode, HUD Inspectors, Grid Overlays).
4. **Responsive Top Menu Bar with Smooth Horizontal Scrolling**:
   - Integrated `overflow-x-auto scrollbar-none` on the secondary navigation bar to allow natural horizontal touch panning on narrow tablet viewports without affecting dropdown positioning.
   - Removed redundant standalone buttons while providing quick categorized dropdown access to Data Imports, Drawing Suite, Spatial Inquiry & Tools, Overlays & HUD, Data Table, and Map Styles.
5. **Universal v3.1.7 Version Synchronization**:
   - Updated package manifests, headers, modals, CAD workspace logs, test suites, and documentation to version `v3.1.7`.

---

## 🚀 What's New in Version 3.1.6

1. **Interactive Building/Corner Coordinate Extraction Tool (`coord_extract`)**:
   - Probe any building corner or map feature with crosshair cursor precision.
   - Instantly extracts and computes dual coordinates: **Ghana National Grid (EPSG:2136)** Eastings ($Y$) & Northings ($X$) in survey feet and meters alongside **WGS84** Latitude and Longitude (6 decimal precision).
   - Features a floating interactive HUD with 1-click clipboard copying, Undo clearing (`Ctrl+Z`), and direct **`+ Add to Dataset`** point generator.
2. **Interactive Precision Building & Parcel Area Measurement Tool (`measure_area`)**:
   - Point-to-point corner placement directly on the satellite or vector map canvas.
   - Real-time floating HUD metrics displaying: **Acres** (4-decimal precision), **Square Feet**, **Square Meters**, **Hectares**, **Perimeter (ft / m)**, and **Perches**.
   - Built-in **Undo** (`Ctrl+Z`) and **Redo** (`Ctrl+Y`) vertex history stack, clear controls, and 1-click **Save Polygon** into the active dataset.
3. **Plan Data Table Custom Distance Precision & Bearing Formatting**:
   - Surveyor controls to customize distance decimal precision (**0 to 4 decimal places**, e.g., `60113.4 ft` vs `60113.4567 ft`).
   - Customizable Whole Circle Bearing format options: standard **DMS** (`057° 36' 15"`) vs decimal minutes **DM** (`057° 36.3'`).
   - Accessible directly in the table header formatting dropdown and the Plan Customizer sidebar.
4. **Streamlined Compact Header Layout**:
   - Clean, icon-badged header navigation with optimized touch and click targets preventing layout wrapping on laptops and mobile devices.
5. **Vitest Automated Test Suite Expansion (39 Passing Tests)**:
   - Added unit tests for custom distance precision formatting and bearing DMS vs DM conversions.

---

## 🚀 What's New in Version 3.1.5

1. **Default OpenStreetMap & High-Resolution Satellite Views**:
   - OpenStreetMap (OSM) configured as the crisp, instantaneous default map style.
   - Robust zoom handling and `maxNativeZoom` limits for Esri World Imagery to prevent blank tile artifacts when zooming past resolution limits.
2. **3-Step Plot Auto-Centralization Logic**:
   - Algorithm calculates exact plot bounding extents ($E_{\min}, E_{\max}, N_{\min}, N_{\max}$).
   - Computes parcel geometric centroid and maps it to the nearest standard Ghana Grid intersection lines for the active paper size (A4–A0) and scale ($1:1,250$ to $1:100,000$).
3. **Canvas Mouse Wheel Zooming & Mobile Responsive Auto-Fit**:
   - Smooth mouse scroll zooming directly inside the Cadastral Plan Generator canvas (matching Cadastral Studio).
   - Dynamic mobile responsive view: the site plan defaults to a complete, unclipped minimum view with zoom buttons (`+`, `-`, `Fit Plan`, `100%`) for inspecting fine details.
4. **Mobile Long-Tap Label Editing & Pillar Repositioning**:
   - Long-press touch gesture (450ms with haptic vibration feedback) on beacon labels and texts to rename or move pillar IDs away from overlapping features on phones and tablets.
5. **Movable Grid Text & Dynamic Grid Line Extensions**:
   - Drag Easting and Northing coordinate annotations on the map canvas to prevent collisions with plot boundaries.
   - Select grid text as a reference and extend the ends of grid lines to directly meet relocated grid text numbers.

---

## 🚀 What's New in Version 3.1.4

1. **Cadastral Scale Selector & Automatic Grid Interval Calibration**:
   - Select standard cadastral scales from **1:1,250**, **1:2,500** (statutory default), **1:5,000**, **1:10,000**, **1:25,000**, **1:50,000**, to **1:100,000**.
   - Grid intervals automatically adapt ($1:1,250 \rightarrow 2,000\text{ ft}$, $1:2,500 \rightarrow 1,000\text{ ft}$, $1:5,000 \rightarrow 500\text{ ft}$, $1:10,000 \rightarrow 250\text{ ft}$, $1:25,000 \rightarrow 100\text{ ft}$).
2. **Custom Starting & Ending Eastings and Northings ($E_{\min}, E_{\max}, N_{\min}, N_{\max}$)**:
   - Dedicated numerical coordinate inputs in the Grid Setup tab allowing surveyors to set exact starting and ending grid coordinates to tightly bound plots or center parcels across large formats (A3–A0).
3. **Paper Size Support (A4, A3, A2, A1, A0) & Auto-Centralize Calculation**:
   - Single-click Auto-Centralize button that calculates beacon centroid and adjusts grid lines across paper formats.
   - Diagnostic plot extent indicator confirming whether the parcel is properly centered inside the neatline grid.
4. **Interactive Shift & Range Expanders**:
   - Quick step buttons to shift grid lines East/West/North/South by 1 interval, or expand cells in X and Y dimensions.
5. **Advanced CAD Modification Engine & OSNAP (v3.1.0 – v3.1.3)**:
   - Precision CAD editing (Move, Copy, Rotate, Trim, Extend, Offset, Split, Join) with visual OSNAP glyphs and right-click context menus.
6. **Automated Vitest Test Suite (38 Passing Tests)**:
   - 38 unit tests verifying Ghana Grid transformations, cadastral geometry, scale-based grid intervals, paper bounds, COGO math, CAD editing tools, snap engine, DXF parsing, elevation profiling, and file parsers.

---

## 📐 Cadastral Studio CAD Capabilities

### 1. Vector Drafting Stage
- **Precision Grid Snapping**: Snaps cursor to statutory 1,000 ft, 500 ft, or 100 ft Ghana Grid intervals.
- **Vertex & Object Snapping**: Snaps to existing beacon pillars and boundary segment midpoints.
- **Live Distance Measuring**: Click any two locations to preview real-time horizontal distance in survey feet and meters.
- **Rubber-band Drafting**: Interactive visual feedback while drafting boundary polylines and road centerlines.

### 2. Context-Sensitive CAD Toolbox (Left Panel)
- Quick selection modes: **Select**, **Beacon Pillar**, **Boundary Polyline**, **Traverse Radiation**, **Measure Distance**, **Road Setback**, **Parcel Subdivision**, and **Elevation Profile**.
- Contextual parameter entry forms with live coordinate previews.

### 3. Boundary Schedule & Multi-Unit Area Inspector (Right Panel)
- Computes Whole Circle Bearings (WCB in $\text{D}^\circ\text{ M}'\text{ S}''$) and Euclidean distances between successive beacons.
- Deconstructs parcel area into **Acres**, **Hectares**, **Perches/Poles**, **Square Feet**, and **Square Meters**.

---

## 🧰 Advanced CAD Modification & OSNAP Engine

MapForge v3.1.4 features full geometric editing tools and precision Object Snaps (OSNAP):

### 1. Interactive CAD Modification Suite
- **Move**: Translate selected beacons, lines, or boundary parcels using a base point.
- **Copy**: Duplicate entities with interactive displacement vectors.
- **Rotate**: Rotate survey geometries around any chosen base station or centroid at arbitrary angles.
- **Trim**: Trim boundary lines or polylines back to intersecting cut boundaries.
- **Extend**: Extend survey lines cleanly to target boundary neatlines or control segments.
- **Offset / Setbacks**: Generate statutory parallel buffer lines (e.g., 50 ft road reservations, 30 ft drainage offsets).
- **Split**: Bisect lines and insert intermediate traverse pillars with automatic bearing/distance recomputation.
- **Join**: Merge collinear or contiguous line segments into single continuous polylines.

### 2. Multi-Mode Snap Engine (OSNAP)
- **Endpoint Snap (🟩)**: Snaps cursor to beacon pillars and vertex endpoints.
- **Midpoint Snap (🔺)**: Snaps to exact geometric centers of boundary legs.
- **Intersection Snap (❌)**: Snaps to true mathematical intersections of boundary and construction lines.
- **Polar Tracking (🔶)**: Guides drafting along $15^\circ, 30^\circ, 45^\circ, 60^\circ, 90^\circ$ radial increments.
- **Ghana Grid Snaps**: Snaps to 1,000 ft, 500 ft, and 100 ft grid coordinates.

### 3. Right-Click Context Menu & Movable Terminal
- Right-click any entity (beacon, line, parcel) or the canvas background to trigger contextual menus (Properties, Radiation, Inverse, Delete, Zoom to Fit).
- Resizable and undockable Surveyor CLI Terminal supporting drag-to-resize, floating windows, and command histories.

---

## ⚡ Surveyor COGO & Traverse Calculations

### Forward Radiation Formula
Given base point $(E_0, N_0)$, Whole Circle Bearing $\theta$, and horizontal distance $L$:
$$\Delta E = L \cdot \sin(\theta), \quad \Delta N = L \cdot \cos(\theta)$$
$$E_1 = E_0 + \Delta E, \quad N_1 = N_0 + \Delta N$$

### Bowditch (Compass Rule) Traverse Adjustment
Distributes linear misclosure proportionally based on the length of each survey leg:
$$C_{E_i} = - \left( \frac{L_i}{\sum L} \right) \cdot \text{Misclosure}_E, \quad C_{N_i} = - \left( \frac{L_i}{\sum L} \right) \cdot \text{Misclosure}_N$$
$$\text{Linear Misclosure} = \sqrt{\Delta E_{\text{total}}^2 + \Delta N_{\text{total}}^2}, \quad \text{Precision Ratio} = 1 : \left( \frac{\sum L}{\text{Misclosure}} \right)$$

---

## 📜 Statutory Cadastral Site Plan Studio (A4–A0 & Scale Grid Controls)

MapForge produces official Cadastral Site Plans matching the guidelines of the **Survey and Mapping Division of the Lands Commission (Ghana)**:

### 1. Scale Selector & Grid Interval Auto-Adjustment (v3.1.4)
- **Comprehensive Cadastral Scales**: Select standard ratios from **1:1,250**, **1:2,500** (statutory standard), **1:5,000**, **1:10,000**, **1:25,000**, **1:50,000**, to **1:100,000**.
- **Automatic Interval Calibration**: Switching scales automatically adjusts grid line intervals:
  - $1:1,250 \rightarrow 2,000\text{ ft grid}$
  - $1:2,500 \rightarrow 1,000\text{ ft statutory default}$
  - $1:5,000 \rightarrow 500\text{ ft grid}$
  - $1:10,000 \rightarrow 250\text{ ft grid}$
  - $1:25,000 \rightarrow 100\text{ ft grid}$
  - $1:50,000 \rightarrow 50\text{ ft grid}$
  - $1:100,000 \rightarrow 25\text{ ft grid}$

### 2. Custom Starting & Ending Eastings/Northings
- **Direct Grid Coordinate Control**: Directly enter exact values for **Starting Easting** ($E_{\min}$), **Ending Easting** ($E_{\max}$), **Starting Northing** ($N_{\min}$), and **Ending Northing** ($N_{\max}$).
- **Tightly Bound Boundaries**: Ensure grid lines sit snugly around parcels and centralize plots on large paper sheets without manual math.
- **Incremental Shift & Cell Steppers**: Step East/West/North/South by 1 interval, or add/subtract grid cells with single-click buttons.
- **Plot Extents & Centroid Diagnostic**: Live validation badge indicating whether the parcel is properly centered inside the neatline grid.

### 3. Multi-Paper Format Support (A4, A3, A2, A1, A0)
- **A4 Sheets**: Standard 2x2 grid lines (1x1 central intersection cell).
- **A3 Sheets**: 3x3 grid lines (2x2 cells) for large subdivisions.
- **A2 to A0 Formats**: 4x4 to 7x7 grid networks for regional cadastral surveys.
- **Auto-Centralize Calculation**: Single-click auto-centering computes beacon centroid and sets optimal grid bounds for any selected paper format and scale.

### 4. Interactive Movable Elements & Live Marginalia
- **Movable North Arrow & Data Table**: Drag and position the True North arrow and Plan Data table anywhere on the sheet without clipping.
- **Adjustable Footer Columns**: Interactively resize footer column widths; Approved Seal column is expanded and completely clear for physical stamping.
- **Universal Text Editing**: Double-click any text in the plan marginalia (surveyor declaration, license number, dates, regional surveyor codes) to edit in place.
- **Isolated A4/A3 Printing**: Clean `@media print` stylesheet isolating the official site plan sheet with zero browser artifacts.

---

## 🌐 Dual Grid Overlays (EPSG:2136 & WGS84)

- **Ghana National Grid (EPSG:2136)**: Gold/amber grid lines with Easting/Northing labels along the bottom and right edges suffixed with `ft E` and `ft N`.
- **Geographic Graticule (WGS84)**: Cyan lines with Latitude/Longitude labels along the left and top edges.
- **Non-Overlapping Anchors**: Co-exist without visual clutter or badge collisions.

---

## 📐 Research & Standards

**📄 Research Title**: *Bridging the Desktop-Mobile Divide: Regional Optimization of Ghana's National Grid for Mobile and Web Applications*  
**👨‍🔬 Author**: Isaac Tetteh-Apotey (*Geomatics Engineer & Software Developer, GhIS Member*)  
**📌 DOI**: [10.5281/zenodo.18133088](https://zenodo.org/doi/10.5281/zenodo.18133088)  

### Ghana Grid Parameters (EPSG:2136)
- **Datum**: Gold Coast / Leigon (Clarke 1880 Ellipsoid)
- **Projection**: War Office Transverse Mercator
- **Central Meridian**: $1^\circ\text{ W} (-1.0^\circ)$
- **Latitude of Origin**: $4^\circ\text{ }40'\text{ }00''\text{ N} (4.6666667^\circ\text{ N})$
- **Scale Factor**: $0.99975$
- **False Easting**: $900,000\text{ Gold Coast Feet } (274,319.739\text{ m})$
- **Survey Foot Conversion**: $1\text{ ft} = 0.3047997101815088\text{ m}$

---

## 🚀 How to Run Locally & Execute Tests

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Local Development Server
```bash
npm run dev
```
Open your browser at `http://localhost:3000`.

### 3. Run Automated Tests
```bash
npm test
```
*Run tests in interactive watch mode:*
```bash
npx vitest
```

### 4. Build for Production
```bash
npm run build
```

---

## 📤 Export Formats

| Format | Extension | Intended Use |
| :--- | :--- | :--- |
| **AutoCAD DXF** | `.dxf` | AutoCAD, Civil 3D, QGIS, Carlson Survey |
| **Cadastral Site Plan** | `.pdf` / `.png` | Official Lands Commission Title Registration & Stamp |
| **GeoJSON** | `.geojson` | Web GIS, PostGIS, Mapbox, Leaflet |
| **KML / KMZ** | `.kml` | Google Earth Pro |
| **Survey CSV** | `.csv` | Total station data tables (`northing, easting, beacon`) |
| **CodeToMap TS** | `.ts` | TypeScript / JavaScript coordinate arrays |
| **BibTeX** | `.bib` | Academic research citations |

---

## 📄 License & Citation

Licensed under the **MIT License**.

```bibtex
@software{tetteh_apotey_mapforge_2026,
  author = {Tetteh-Apotey, Isaac},
  title = {MapForge: Geospatial Data Visualization Platform with Ghana Grid Support},
  year = {2026},
  publisher = {GitHub / Zenodo},
  doi = {10.5281/zenodo.18133088},
  url = {https://github.com/life2allsofts/MapForge}
}
```

---

<div align="center">
  <sub>Designed & engineered for Geomatics Engineers, Licensed Surveyors, and Geospatial Developers 🇬🇭</sub>
</div>

---

## 📜 Cadastral Site Plan Generator (Lands Commission Standard)

MapForge implements the standardized Cadastral Site Plan layout matching the official requirements of the **Survey and Mapping Division of the Lands Commission (Ghana)**:

### 1. 4-Grid Line Intersection Geometry
- Standardized for a **scale of 1:2,500** printed on standard **A4 Sheet** (portrait or landscape).
- Features **4 intersecting grid lines** forming a central square with grid intervals of **1,000 ft** (e.g. $1,311,000\text{ ft E} \times 390,000\text{ ft N}$, $1,311,000\text{ ft E} \times 391,000\text{ ft N}$, $1,312,000\text{ ft E} \times 390,000\text{ ft N}$, and $1,312,000\text{ ft E} \times 391,000\text{ ft N}$).
- **Automatic Intermediate Grid Interval Fallback**: For smaller parcels or compact views, it automatically shifts to **500 ft** intermediate grid intervals (e.g., $1,311,500\text{ ft E}, 390,500\text{ ft N}$) ensuring four grid lines always intersect properly on A4.
- The subject plot is mathematically centered within the square formed by the intersection of the four grid lines.

### 2. Interactive 4-Corner Drawing Workflow
1. Select **"Cadastral Box"** from the Drawing menu or Top Menu Bar.
2. Click the 4 corners surrounding your plot of interest on the interactive map.
3. MapForge captures the corners, computes the optimal Ghana Grid bounding box, centers the plot, and opens the **Cadastral Site Plan Studio**.

### 3. Movable Beacon Labels & Live Canvas Editing
- **Movable Beacon Labels**: Click and drag any beacon label on the canvas. If moved, a leader line links the label back to the point.
- **Double-Click Canvas Editing**: Double-click on any corner beacon label ($P_1, P_2, P_3, P_4$), plan title, applicant name, area text, or endorsement blocks directly on the preview sheet to edit live.
- **Dynamic Table Rows & Columns**: Add custom rows (tie-in stations, extra beacons) and custom columns (Remarks, Elevation, Adjoining Owners) to the Plan Data table.
- **Computes Whole Circle Bearings ($\text{WCB}^{\circ \ \prime \ \prime\prime}$)** and distance in feet/meters between successive beacon points.
- **Accurate Parcel Acreage ($\text{Acres}$)**, hectares ($\text{Ha}$), and square feet ($\text{sq ft}$).
- **Crisp Intersecting Borders**: Standard neatline border geometry with 90° corner intersections and 4-line grid crosshairs (+).

### 4. Plan Metadata & Surveyor Input Fields
- **Plan Title & Purpose**: Plan of Land, Cadastral Site Plan, Title Registration, etc.
- **Client / Applicant Name**: e.g., Chief Kwesi Mensah & Family
- **Locality & District**: e.g., Oyarifa / Ga East Municipal
- **16 Regions of Ghana**: Select from Ghana's 16 administrative regions with automatic Regional Surveyor bracket codes (e.g. `GAR` for Greater Accra, `AR` for Ashanti, `WR` for Western, `CR` for Central, `ER` for Eastern, etc.).
- **Regional Surveyor Abbreviation Input**: Editable custom code field for `Regional Surveyor, (GAR)`.
- **Scale**: 1:2,500 (Standard Cadastral), 1:1,250, 1:5,000, 1:10,000
- **Surveyor Name & License No.**: Official Licensed Surveyor credentials and Lands Commission Plan No.
- **Survey Date & Sheet No.**

### 5. High-Resolution Output & Isolated A4 Printing
- **Isolated A4 Print Mode**: Dedicated `@media print` rules isolating strictly the official A4 site plan document with no headers, sidebars, or modal UI artifacts.
- **PNG / SVG / PDF Export**: High-resolution image export for digital submission and official documentation.

---

## 🌐 Dual Grid Overlays & High-Legibility Badges

MapForge provides independent, high-contrast grid line visualization engineered to prevent digit truncation or overlap:

1. **Geo Grid (WGS84 Lat/Lon)**:
   - Dynamic degree graticule lines rendered in sky cyan.
   - Latitude labels placed along the **left viewport edge** (e.g., `5.6000° N`).
   - Longitude labels placed along the **top viewport edge** offset below the menu bar (e.g., `0.2000° W`).
   - Styled with high-contrast pills (`border-sky-400 font-mono text-sky-200 shadow-2xl`) with non-clipping dynamic width.

2. **Ghana National Grid (EPSG:2136 War Office Foot Grid)**:
   - Metric/Foot projection grid lines rendered in gold/amber.
   - Northing grid lines with labels along the **right viewport edge** suffixed with **`ft N`** (e.g., `334,000 ft N`).
   - Easting grid lines with labels along the **bottom viewport edge** suffixed with **`ft E`** (e.g., `1,196,000 ft E`).
   - Styled with high-contrast pills (`border-amber-400 font-mono text-amber-300 shadow-2xl`).

3. **Zero Visual Overlap & Full Coordinate Legibility**:
   - Labels are anchored on distinct view edges (Left/Top for Geo, Right/Bottom for Ghana Grid).
   - Removed fixed Leaflet div-icon constraints, ensuring all digits, thousands separators, and unit suffixes (`ft E`, `ft N`, `° N`, `° W`) render completely and legibly.

---

## ✏️ Spatial Drawing Suite

MapForge includes an interactive spatial drawing toolbar anchored on the map canvas and top navigation menu:

1. **Point Marker Tool**: Click anywhere on the map canvas to place a labeled marker point and specify custom point labels.
2. **Line Transect Tool**: Click two or more vertices to construct line strings. Includes real-time geodesic segment distance measurements.
3. **Polygon Area Tool**: Click multiple points to bound an area. Moving near the origin point prompts an auto-close modal dialog to finalize the polygon with semi-transparent color fill.
4. **Cadastral Box Tool**: Click 4 corners around a parcel to automatically center it inside the standard 4-intersecting grid lines and open the Cadastral Plan Studio.
5. **Freehand Pencil Tool**: Hold and drag the mouse cursor freely across the canvas to record smooth sketch lines.
6. **Undo / Redo History**: Seamlessly step backward (`Ctrl+Z`) or forward (`Ctrl+Y`) through active drawing vertices without losing progress.

---

## 🗂️ Extensible Top Navigation Bar & Live HUD

The Top Menu Bar organizes key platform tools into non-clipped, floating dropdown menus with direct action handlers:
- **Data & Imports**: Quick launch for Python Code to Map, CSV Uploader, KML Importer, and GeoJSON Manager. Automatically opens the left workspace panel.
- **Drawing Suite**: Direct activation of Point Marker Tool, Line Transect Tool, Polygon Area Tool, Cadastral Box, Freehand Pencil, Coordinate Entry, and Clear Canvas.
- **Overlays & HUD**: Granular toggles for:
  - Top Bar Live Inspector
  - Canvas Inspector HUD (bottom-left)
  - Canvas Zoom Controls (top-right)
  - Canvas Map Legend (bottom-right)
  - Geo Grid Lines (Lat / Lon)
  - Ghana National Grid Lines (EPSG:2136)
  - Permanent Point Labels
- **Data Table**: Direct toggle for the interactive Data Inspector Table.
- **Cadastral Plan**: Quick access button to launch the Lands Commission Cadastral Site Plan Studio.
- **Map Style**: Instant basemap layer selector (CARTO Dark, CARTO Light, OSM, Esri Satellite, OpenTopoMap) and Dark/Light UI theme toggle.
- **Map Navigation Controls**: Clean icon buttons for Zoom In (`+`), Zoom Out (`-`), Recenter & Fit Data, and Fullscreen.
- **Live Coordinates Inspector**: Real-time cursor coordinates in WGS84 and Ghana Grid feet with 1-click clipboard copy.
- **Export Options**: Launch the multi-format export dialog.
- **Hide / Show Bar**: Click "Hide Bar" or the "Menu Bar" toggle button in the header to maximize map viewport height.

---

## 📐 Research & Standards

MapForge is built upon geomatics research addressing coordinate transformation in Ghana:

**📄 Title**: *Bridging the Desktop-Mobile Divide: Regional Optimization of Ghana's National Grid for Mobile and Web Applications*  
**👨‍🔬 Author**: Isaac Tetteh-Apotey (Geomatics Engineer & Software Developer, GhIS Member)  
**📌 DOI**: [10.5281/zenodo.18133088](https://zenodo.org/doi/10.5281/zenodo.18133088)  

### Ghana Surveying Standards (EPSG:2136)

| Parameter | Value | Description |
|-----------|-------|-------------|
| **Datum** | Gold Coast / Leigon | Clarke 1880 Ellipsoid |
| **Projection** | War Office Transverse Mercator | EPSG:2136 |
| **Central Meridian** | 1° W (-1.0°) | Origin of longitude |
| **Latitude of Origin** | 4.666666666666667° N | 4° 40' 00" N |
| **Scale Factor** | 0.99975 | Applied to central meridian |
| **False Easting** | 274,319.739 m | 900,000 Gold Coast feet |
| **False Northing** | 0 m | Origin |
| **Unit** | Gold Coast Survey Foot | `1 ft = 0.3047997101815088 m` |

---

## 🏗️ System Architecture

```
                               ┌────────────────────────────────────────────────────────┐
                               │                    MapForge Frontend                   │
                               ├────────────────────────────────────────────────────────┤
                               │                                                        │
┌───────────────────────────┐  │   ┌───────────────────┐       ┌────────────────────┐   │
│   Left Menu Drawer        │  │   │     Header        │       │  Right Menu Drawer │   │
│ (Data Tools & Workspace)  │  │   │ (Menu Bar Toggle) │       │(All-Tools Launcher)│   │
│ - Code to Map             │──┼──>└─────────┬─────────┘<──────┼─ - Version & Author│   │
│ - CSV Uploader            │  │             │                 │  - Theme Palettes  │   │
│ - KML Importer            │  │             ▼                 │  - Dark Mode       │   │
│ - GeoJSON Manager         │  │   ┌───────────────────┐       │  - Research DOI    │   │
│ - Ghana Grid Converter    │  │   │    Top Menu Bar   │       └────────────────────┘   │
│ - Data Inspector Table    │  │   │(Extensible Menu)  │                                │
└─────────────┬─────────────┘  │   └─────────┬─────────┘                                │
              │                │             │                                          │
              │                │             ▼                                          │
              ▼                │   ┌───────────────────┐                                │
┌───────────────────────────┐  │   │  Interactive Map  │                                │
│    Parsing & Transformation│  │   │  (Leaflet Canvas) │                                │
│ - proj4 (EPSG:2136)       │──┼──>│ - Drawing Suite   │                                │
│ - Python AST/Regex Parser │  │   │ - Grid Overlays   │                                │
│ - CSV / KML / GeoJSON     │  │   │ - Cursor HUD      │                                │
└───────────────────────────┘  │   └───────────────────┘                                │
                               │                                                        │
                               └────────────────────────────────────────────────────────┘
```

---

## 📁 Project Structure & File Guide

```
MapForge/
├── .env.example                # Template for environment variables
├── .gitignore                  # Git ignore directives
├── index.html                  # HTML entry point with Leaflet CSS and Google Fonts
├── metadata.json               # Application name, description, and capabilities
├── package.json                # Dependencies, scripts, and version (v3.3.6)
├── README.md                   # Comprehensive platform documentation & guide
├── tsconfig.json               # TypeScript compiler configuration
├── vite.config.ts              # Vite bundler setup and aliases
├── tests/                      # Automated Vitest Test Suite
│   ├── ghanaGrid.test.ts       # EPSG:2136 War Office TM conversions & validation
│   ├── cadastralPlan.test.ts   # Bearings, area, grid bounds, scale intervals, regions, custom precision
│   ├── cadastralPlanDataTableControls.test.tsx # 8-way table resizing, wrapping, PNG filter & _Layout DXF tests
│   ├── cadastralPlanDataTableV332.test.tsx    # 4-corner pull table scaling & 2-grid fit
│   ├── gridDefaultsAndControlRow.test.tsx     # CAD grid export defaults & Control Point Row 1 schedule tests
│   ├── landsCommissionGridAndNorthArrow.test.tsx # 500 ft rounding, truncated stubs, border_trimmed vs edge_ticks, Meridian 1° West
│   ├── sitePlanGeneratorV330.test.tsx         # Site Plan Generator launcher & CSV Northings/Eastings/Label tests
│   ├── sitePlanLayoutV333.test.tsx            # Layout dimensions & grid/corner text height tests
│   ├── roadReservation.test.ts # Statutory road reservations, right-of-way offsets, area deductions
│   ├── geoSearch.test.ts       # Ghana town geocoding search, boundary filters, coordinate HUD
│   ├── topMenuBarDropdown.test.tsx # Top navigation dropdowns and movable toolbar state
│   ├── cogoTraverse.test.ts    # Forward radiation, Bowditch adjustment, setbacks, subdivision
│   ├── cadEditingTools.test.ts # Move, copy, rotate, trim, extend, offset, split, join
│   ├── cadSnapEngine.test.ts   # Endpoint, midpoint, intersection, polar tracking, grid snaps
│   ├── dxfCad.test.ts          # AutoCAD R12 DXF & DWG export structure and entity parser
│   ├── elevationProfile.test.ts# Chainage stationing and terrain slope cross-sections
│   └── parsers.test.ts         # Python code, CSV, GeoJSON, and KML parsers
└── src/
    ├── main.tsx                # React root renderer
    ├── App.tsx                 # Main application state and workspace layout
    ├── index.css               # Global CSS styles with Tailwind CSS directives & @media print
    ├── types.ts                # Central TypeScript definitions and interfaces
    ├── types/
    │   └── cadSurveyTypes.ts   # CAD, COGO, Beacon, Layer, Snap, and Traverse types
    ├── data/
    │   └── sampleDatasets.ts   # Preloaded Python code, CSV, KML, and GeoJSON samples
    ├── utils/
    │   ├── ghanaGrid.ts        # EPSG:2136 War Office Transverse Mercator proj4 engine
    │   ├── cadastralPlan.ts    # 500 ft/1,000 ft grid geometry, truncated stubs, A4-A0 scaling, WCB bearings
    │   ├── cadastralDxf.ts     # Statutory Site Plan AC1015 DXF & native DWG generator
    │   ├── autocadDxfSerializer.ts # AutoCAD AC1015 handle integrity & _Layout class normalizer
    │   ├── cogoTraverse.ts     # Forward radiation, Bowditch adjustment, setbacks, parcel slicing
    │   ├── cadEditingTools.ts  # Geometry transformation & topology algorithms
    │   ├── cadSnapEngine.ts    # Precision Object Snap (OSNAP) and polar tracking math
    │   ├── dxfCad.ts           # AutoCAD R12 ASCII DXF generator and entity parser
    │   ├── elevationProfile.ts # Terrain transects and chainage station calculations
    │   ├── parsers.ts          # Python, CSV, KML, and GeoJSON text parsers
    │   └── exportMap.ts        # GeoJSON, KML, CSV, TS Code, SVG, and BibTeX generators
    └── components/
        ├── Header.tsx             # Top navigation header with Mode Switcher (Site Plan / GIS / CAD)
        ├── LeftMenuDrawer.tsx     # Left hamburger drawer for workspace tools
        ├── RightMenuDrawer.tsx    # Right hamburger drawer with all-tools directory
        ├── InteractiveMap.tsx     # Leaflet map with Spatial Drawing Suite & Grid Overlay
        ├── UserGuideModal.tsx     # Step-by-step interactive onboarding modal guide
        ├── ExportModal.tsx        # Multi-format export dialog (GeoJSON, KML, CSV, SVG, PNG)
        ├── cad/                   # CAD Surveying Studio Workspace
        │   ├── CadastralStudioWorkspace.tsx # Master CAD layout & interaction controller
        │   ├── CadCanvas.tsx      # High-precision vector SVG drafting stage
        │   ├── CadTopMenu.tsx     # CAD pull-down menu bar (File, Draw, COGO, Tools)
        │   ├── CadLeftPanel.tsx   # Context-sensitive CAD toolbox & COGO forms
        │   ├── CadRightSchedule.tsx# Live boundary schedule table & multi-unit area inspector
        │   └── CadTerminal.tsx    # Resizable Surveyor CLI terminal console
        └── cadastral/             # Statutory Lands Commission Site Plan Studio
            ├── CadastralPlanModal.tsx     # Full-screen site plan generator & print studio
            ├── CadastralMapCanvas.tsx     # High-resolution SVG site plan & border-trimmed grid renderer
            ├── CadastralPlanDataTable.tsx # 8-way resizable auto-wrapping Plan Data schedule
            ├── CadastralPlanForms.tsx     # Grid Style, 500 ft Truncated Mode, Scale & Marginalia controls
            ├── CadExportModal.tsx         # Selective DXF/DWG export dialog with text height & grid style
            └── CadastralPlanHeader.tsx    # Site plan top action bar and paper selector
```

---

## 🚀 How to Run Locally

### Prerequisites

- **Node.js**: Version 18.0 or higher
- **npm**: Version 9.0 or higher

### Step-by-Step Local Setup

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/life2allsofts/MapForge.git
   cd MapForge
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Start Development Server**:
   ```bash
   npm run dev
   ```

4. **Access Application**:
   Open your browser and navigate to:
   ```
   http://localhost:3000
   ```

5. **Build for Production**:
   ```bash
   npm run build
   ```

6. **Lint Code**:
   ```bash
   npm run lint
   ```

---

## 🇬🇭 Ghana Grid Support (EPSG:2136)

MapForge automatically detects whether coordinates are input as WGS84 Lat/Lon degrees or Ghana Grid Survey Feet / Meters.

### Example Conversion Usage in Code:

```typescript
import { ghanaGridToWGS84, wgs84ToGhanaGrid } from './utils/ghanaGrid';

// Convert Accra Central Ghana Grid Survey Feet to WGS84
const wgsResult = ghanaGridToWGS84(900000, 114250);
console.log(wgsResult.lat, wgsResult.lon); // Output: ~ 5.590° N, -0.182° W

// Convert WGS84 Lat/Lon back to Ghana Grid
const gridResult = wgs84ToGhanaGrid(5.590, -0.182);
console.log(gridResult.eastingFt, gridResult.northingFt); // Output: ~ 900,000 ft, 114,250 ft
```

---

## 📄 License & Citation

This project is licensed under the **MIT License**.

When using MapForge for academic or research publications, please cite the underlying research:

```bibtex
@software{tetteh_apotey_mapforge_2026,
  author = {Tetteh-Apotey, Isaac},
  title = {MapForge: Geospatial Data Visualization Platform with Ghana Grid Support},
  year = {2026},
  publisher = {GitHub / Zenodo},
  doi = {10.5281/zenodo.18133088},
  url = {https://github.com/life2allsofts/MapForge}
}
```

---

<div align="center">
  <sub>Built with ❤️ for Geomatics Engineers, Surveyors, and Data Scientists 🇬🇭</sub>
</div>
