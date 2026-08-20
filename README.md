# MapForge & Cadastral Studio 🗺️📐

**The Professional Web GIS & Cadastral Surveying CAD Studio — with Seamless Ghana Grid (EPSG:2136), Surveyor COGO Suite, Bowditch Traverse Adjustment, AutoCAD DXF Interoperability, and Statutory Lands Commission Site Plan Generator**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/badge/Version-3.0.0-emerald.svg)](https://github.com/life2allsofts/MapForge)
[![Tests](https://img.shields.io/badge/Tests-24%20Passing-brightgreen.svg)](https://github.com/life2allsofts/MapForge)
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
- [What's New in Version 3.0.0](#-whats-new-in-version-300)
- [Workspace Modes: GIS vs CAD Studio](#-workspace-modes-gis-vs-cad-studio)
- [Cadastral Studio CAD Capabilities](#-cadastral-studio-cad-capabilities)
- [Surveyor COGO & Traverse Calculations](#-surveyor-cogo--traverse-calculations)
- [AutoCAD DXF & Elevation Profiles](#-autocad-dxf--elevation-profiles)
- [Statutory Cadastral Site Plan Studio (A4/A3)](#-statutory-cadastral-site-plan-studio-a4a3)
- [Dual Grid Overlays (EPSG:2136 & WGS84)](#-dual-grid-overlays-epsg2136--wgs84)
- [Research & Standards](#-research--standards)
- [How to Run Locally & Execute Tests](#-how-to-run-locally--execute-tests)
- [Export Formats](#-export-formats)
- [License & Citation](#-license--citation)

---

## 🎯 Overview

**MapForge** bridges the desktop-mobile and GIS-CAD divide for geomatics engineers, licensed surveyors, cartographers, and land administrators. It brings desktop-caliber CAD surveying workflows directly into a fast, modern browser interface while preserving statutory compliance with the **Survey and Mapping Division of the Lands Commission (Ghana)** and standard CAD tools (AutoCAD, Civil 3D, QGIS, Carlson Survey).

### Key Highlights
- 📐 **Dedicated Cadastral Studio CAD Workspace (v3.0.0)**: Vector CAD stage with grid snaps (1,000 ft / 500 ft / 100 ft), vertex snapping, distance measuring, movable beacons, rubber-band polylines, and pan/zoom navigation.
- 🧭 **Surveyor COGO Suite**: Forward traverse radiation ($dE = \text{Dist} \cdot \sin(\theta)$, $dN = \text{Dist} \cdot \cos(\theta)$), inverse bearing and distance with back-bearings, Bowditch compass rule traverse adjustment, 50 ft statutory road setbacks, and parcel subdivisions.
- 💾 **Bidirectional AutoCAD DXF Interoperability**: Export and import standard AutoCAD R12 ASCII DXF files with structured layers (`SURVEY_BOUNDARY`, `BEACONS`, `BEACON_LABELS`, `BEARINGS_DISTANCES`, `GRID_NET`, `SETBACKS_BUFFERS`).
- ⛰️ **Elevation Profile Generator**: Cross-sectional terrain profiles along boundary transects with chainage stations (`0+00`, `1+50`), slope gradients (%), and min/max elevation deltas.
- 📜 **Lands Commission Statutory Site Plan Studio**: Standard A4/A3 site plans with 4-grid line intersections, movable True North arrow, movable boundary data table, scale bar, and editable surveyor marginalia.
- 💻 **Surveyor CLI Terminal**: Fast, keyboard-driven command prompt for radiating points, executing traverse adjustments, and computing inverse bearings.

---

## 🚀 What's New in Version 3.0.0

1. **Dual Workspace Architecture (Web GIS + CAD Studio)**:
   - Compact, space-efficient header with a dedicated **Mode Switcher** to toggle seamlessly between **Web GIS Mode** (Leaflet satellite basemaps) and **Cadastral Studio (CAD)**.
2. **Interactive Vector CAD Drafting Canvas**:
   - High-precision SVG drafting environment with pan, zoom, grid snaps (1,000 ft, 500 ft, 100 ft), vertex snapping, distance measuring, and multi-beacon drag-and-drop.
3. **Surveyor COGO Engine**:
   - **Traverse Radiation**: Radiate new boundary pillars from any base point using Whole Circle Bearing (`D° M' S"`) and horizontal distance.
   - **Bowditch Compass Rule Adjustment**: Calculate linear misclosure, angular closure, precision ratios (e.g., `1:15,000`), and automatically distribute corrections.
   - **Inverse Bearing & Distance**: Instant forward bearing, back bearing ($+180^\circ$), $\Delta E$, $\Delta N$, and distance between any two stations.
   - **Statutory Road Setbacks**: Generate 50 ft road reservation buffer lines along centerlines.
   - **Parcel Subdivision**: Proportionally split plots into equal parcels.
4. **AutoCAD DXF R12 Export & Ingestion**:
   - Export and import CAD drawings with dedicated layers and clean typography for AutoCAD, Civil 3D, and QGIS.
5. **Elevation Profile Generator**:
   - Compute engineering chainage stations, elevation changes, and terrain slope percentages along boundary lines.
6. **Surveyor CLI Terminal**:
   - Interactive bottom console supporting commands like `RAD 124-30-15 450 BP.2`, `INV BP.1 BP.2`, `BOWDITCH`, `SETBACK 50`, `SUBDIV 2`, `DXF`, and `HELP`.
7. **Automated Vitest Test Suite**:
   - 24 automated unit tests verifying Ghana Grid transformations, cadastral geometry, COGO math, DXF parsing, elevation profiling, and file parsers.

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

## 📜 Statutory Cadastral Site Plan Studio (A4/A3)

MapForge produces official Cadastral Site Plans matching the guidelines of the **Survey and Mapping Division of the Lands Commission (Ghana)**:
- **4-Grid Line Intersection Geometry**: Mathematically centers parcels within a 4-grid line square on standard 1,000 ft (or 500 ft) Ghana Grid multiples.
- **Movable North Arrow & Data Table**: Drag and position the True North arrow and Plan Data table anywhere on the sheet without clipping.
- **Adjustable Footer Columns**: Interactively resize footer column widths; Approved Seal column is expanded and completely clear for physical stamping.
- **Universal Text Editing**: Double-click any text in the plan marginalia (surveyor declaration, license number, dates, regional surveyor codes) to edit in place.
- **Isolated A4 Printing**: Clean print stylesheet isolating the official site plan sheet with zero browser artifacts.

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
├── package.json                # Dependencies, scripts, and version (2.0.2)
├── README.md                   # Comprehensive platform documentation & guide
├── tsconfig.json               # TypeScript compiler configuration
├── vite.config.ts              # Vite bundler setup and aliases
└── src/
    ├── main.tsx                # React root renderer
    ├── App.tsx                 # Main application state and workspace layout
    ├── index.css               # Global CSS styles with Tailwind CSS directives & @media print
    ├── types.ts                # Central TypeScript definitions and interfaces
    │
    ├── data/
    │   └── sampleDatasets.ts   # Preloaded Python code, CSV, KML, and GeoJSON samples
    │
    ├── utils/
    │   ├── ghanaGrid.ts        # EPSG:2136 War Office Transverse Mercator proj4 engine
    │   ├── cadastralPlan.ts    # Lands Commission 4-grid line geometry, WCB bearings & acreage calculation
    │   ├── parsers.ts          # Python, CSV, KML, and GeoJSON text parsers
    │   └── exportMap.ts        # GeoJSON, KML, CSV, TS Code, SVG, and BibTeX generators
    │
    └── components/
        ├── Header.tsx             # Top navigation header with badges & menu bar trigger
        ├── TopMenuBar.tsx         # Extensible top navigation bar with dropdown menus
        ├── LeftMenuDrawer.tsx     # Left hamburger drawer for workspace tools
        ├── RightMenuDrawer.tsx    # Right hamburger drawer with all-tools directory
        ├── InteractiveMap.tsx     # Leaflet map with Spatial Drawing Suite, Cadastral Box & Grid Overlay
        ├── CadastralPlanModal.tsx # Lands Commission Standard A4 Site Plan Generator & Print Studio
        ├── CodeToMapEditor.tsx    # Python Matplotlib code editor & parser UI
        ├── CSVUploader.tsx        # CSV dropzone and header mapping UI
        ├── KMLUploader.tsx        # KML/KMZ Google Earth parser UI
        ├── GeoJSONUploader.tsx    # GeoJSON FeatureCollection manager UI
        ├── GhanaGridConverter.tsx # Interactive EPSG:2136 coordinate calculator
        ├── DataPreviewTable.tsx   # Searchable, editable spatial data inspector table
        ├── UserGuideModal.tsx     # 6-step interactive onboarding modal guide
        └── ExportModal.tsx        # Multi-format export dialog (GeoJSON, KML, CSV, SVG, PNG)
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
