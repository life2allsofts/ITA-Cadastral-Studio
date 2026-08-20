# MapForge 🗺️

**Forge interactive, publication-ready maps from Python code, CSV, KML, and GeoJSON — with seamless Ghana Grid (EPSG:2136) transformation support, Spatial Drawing Suite & Lands Commission Cadastral Site Plan Generator**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/badge/Version-2.1.1-amber.svg)](https://github.com/life2allsofts/MapForge)
[![React](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Leaflet](https://img.shields.io/badge/Leaflet-GIS_Mapping-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Proj4js](https://img.shields.io/badge/Proj4js-Ghana_Grid-0055FF?style=for-the-badge)](https://github.com/proj4js/proj4js)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)

> 🎓 **Research-Backed**: Built on peer-reviewed research by Isaac Tetteh-Apotey (Geomatics Engineer & Software Developer)

---

## 📋 Table of Contents

- [Overview](#-overview)
- [What's New in Version 2.1.1](#-whats-new-in-version-211)
- [What's New in Version 2.1.0](#-whats-new-in-version-210)
- [Features](#-features)
- [Cadastral Site Plan Generator & Inquiry Suite](#-cadastral-site-plan-generator--inquiry-suite)
- [Dual Grid Overlays & High-Legibility Badges](#-dual-grid-overlays--high-legibility-badges)
- [Spatial Drawing Suite](#-spatial-drawing-suite)
- [Extensible Top Navigation Bar & Live HUD](#-extensible-top-navigation-bar--live-hud)
- [Research & Standards](#-research--standards)
- [System Architecture](#-system-architecture)
- [Project Structure & File Guide](#-project-structure--file-guide)
- [How to Run Locally](#-how-to-run-locally)
- [Ghana Grid Support (EPSG:2136)](#-ghana-grid-support-epsg2136)
- [Export Formats & Citations](#-export-formats--citations)
- [License & Citation](#-license--citation)

---

## 🎯 Overview

**MapForge** is a comprehensive web application that transforms geospatial data into interactive, publication-grade maps and standardized Cadastral Site Plans. Whether you are a data scientist pasting Python code (`matplotlib`/`folium`), a surveyor working with KML/KMZ files, a researcher analyzing CSV coordinate tables, or a licensed surveyor preparing Lands Commission certified site plans, MapForge provides an end-to-end workspace to visualize, inspect, convert, draw, edit, and export your geospatial data.

### Key Highlights
- 🧭 **Refined North Arrow & Clean Transparent Canvas (v2.1.1)**: North arrow positioned at standard default coordinates on the upper-left grid margin below the table. Transparent neatline rendering ensures zero occlusion when dragging or positioning anywhere across the plan.
- 🏛️ **Adjustable Footer Columns & Expanded Seal Column (v2.1.0)**: Drag vertical borders to resize footer columns interactively. The Approved Seal column is cleanly expanded to the right and left completely empty for official Lands Commission physical stamping.
- ✏️ **Universal Bottom Section Editing (v2.1.0)**: Every single text item across the footer block—licensed surveyor declaration text, dates, surveyor license numbers, signature lines, approval titles, and regional surveyor codes—is double-click editable in place.
- 🖐️ **Movable Plan Data Table & True North Arrow**: Lift and drag both the Plan Data table and the True North arrow to position them anywhere across the cadastral plan.
- 📐 **Intersecting Grid Lines & Auto-Scaling Table**: Plan Data table features complete intersecting horizontal and vertical borders with automated font scaling to guarantee perfect legibility without overflow.
- 📂 **Flexible CSV Cadastral Importer with Tie-Line Support**: Import survey coordinates directly formatted as `northing, easting, beacon`, select connection geometry (polygon, line, or points), designate control and closure points, and auto-compute tie lines.
- 🔍 **Interactive Cadastral Inquiry & Inspection Suite**: Real-time measure tools (verify 1,000 ft grid intervals), Area Calculator, Coordinate Generator, and Volume computation logged directly to a dockable bottom terminal.

---

## 🚀 What's New in Version 2.1.1

1. **North Arrow Visibility & Clean Default Positioning**:
   - Fixed issue where the North arrow and meridian text were obscured under the Plan Data table in the top-left corner. Default position now sits cleanly at `top: 135px, left: 16px` on the left grid margin, matching statutory Lands Commission site plans.
   - Set SVG neatline rectangle background fill to `none` (transparent) and changed map wrapper overflow to `overflow-visible`, ensuring the North arrow is never clipped, hidden, or masked by white fills when moved to the left, right, or corners.
   - Raised North Arrow container `z-index` to `z-30` above the map canvas and table layers for uninterrupted drag-and-drop lifting and repositioning.

---

## 🚀 What's New in Version 2.1.0

1. **Clean Expanded Approved Seal Box**:
   - Removed all text and watermarks from the Approved Seal column, leaving a pristine, open stamping area ready for the official Lands Commission round seal.
   - Expanded the column width to the right (default 36%–40%) to comfortably accommodate standard statutory stamping dimensions.
2. **Interactive Adjustable Footer Columns**:
   - Added interactive draggable vertical divider handles between all three footer columns (Licensed Surveyor, Approved Seal, Regional Surveyor Approval).
   - Real-time percentage feedback and preset buttons (`Expanded Seal (36%)`, `Extra Wide Seal (40%)`, `Standard (30%)`, and `Reset`).
3. **Universal Bottom Section In-Place Editing**:
   - Double-click to edit any text element in the footer: declaration prefix (`I,`), surveyor name, dot leader lines, declaration body statement, signature lines, date labels, license labels, approval title (`APPROVED`), director title (`FOR: DIRECTOR OF SURVEYS`), and regional surveyor titles/codes.

---

## 🚀 What's New in Version 2.0.6

1. **Movable Table & North Arrow**:
   - Implemented drag handles for both the **Plan Data table** and the **True North arrow**.
   - Default position for the North arrow is at the left beside the 1,000 ft grid line.
2. **Grid Table with Intersecting Column & Row Lines**:
   - The Plan Data table features clean, continuous intersecting border lines separating every row and column.
   - Text size automatically scales down when additional columns or rows are added.

---

## 🚀 What's New in Version 2.0.5

1. **CSV Cadastral Importer (`northing, easting, beacon`)**:
   - Flexible delimiter parsing (tabs, commas, spaces).
   - Point role assignment: select plot boundary corners, control pillars, and closure control points.
   - Automatic Tie Line calculation (bearing & distance) from the first control point to the first plot corner.
   - 1-click transition from CSV import to the official Cadastral Plan & Table.
2. **Cadastral Inquiry Suite Dock**:
   - Added dockable terminal console at the bottom of the Cadastral Plan Studio.
   - Measure tool, area calculator, coordinate inspector, and earthwork volume analysis.

---

## ✨ Features

| Feature | Description | Status |
|---------|-------------|--------|
| 🖐️ **Movable Table & North Arrow** | Lift and drag table and north arrow anywhere on the cadastral plan | ✅ Live (v2.0.6) |
| 📐 **Intersecting Table Grid & Auto-Scaling** | Row/column intersecting lines with dynamic text scaling | ✅ Live (v2.0.6) |
| 🏛️ **Statutory Clean Seal Layout** | Proportional footer with empty square seal box | ✅ Live (v2.0.6) |
| ✏️ **Universal Double-Click Editing** | In-place editing of all headers, cells, and plan text | ✅ Live (v2.0.6) |
| 📂 **CSV Cadastral Importer** | Import `northing, easting, beacon` with control & closure point selection | ✅ Live (v2.0.5) |
| 🔍 **Inquiry & Measure Terminal** | Measure distances, verify 1,000 ft grid lines, compute area & volume | ✅ Live (v2.0.4) |
| 📜 **Cadastral Site Plan Generator** | Lands Commission A4 site plan with 4 intersecting grid lines, beacon schedule & acreage | ✅ Live (v2.0.2) |
| 🖐️ **Movable Beacon Labels** | Drag-and-drop beacon labels with leader lines to eliminate overlaps | ✅ Live (v2.0.2) |
| 🖨️ **Print & PDF Isolation** | Verified A4 print engine with zero blank pages and no application artifacts | ✅ Live (v2.0.2) |
| 📊 **Dynamic Table Rows & Columns** | Add custom columns (Remarks, Elevation) and station rows to Plan Data table | ✅ Live (v2.0.2) |
| 🏛️ **16 Regions & Surveyor Code** | Select Ghana region and customize Regional Surveyor code `(GAR, AR, WR, CR)` | ✅ Live (v2.0.2) |
| 📊 **Dynamic Table Rows & Columns** | Add custom columns (Remarks, Elevation) and station rows to Plan Data table | ✅ Live (v2.0.2) |
| 🏛️ **16 Regions & Surveyor Code** | Select Ghana region and customize Regional Surveyor code `(GAR, AR, WR, CR)` | ✅ Live (v2.0.2) |
| 📐 **4-Corner Cadastral Box Tool** | Draw 4 corners around a plot to center it inside 4-grid line intersections | ✅ Live |
| 📝 **Code to Map** | Parses Python `matplotlib`/`folium` cluster arrays and figures | ✅ Live |
| ✏️ **Spatial Drawing Suite** | Interactive Point, Line, Polygon, Freehand, and Cadastral Box tools with Undo/Redo | ✅ Live |
| 🌐 **Dual Grid Line Overlays** | Independent toggles for Geo (Lat/Lon) and Ghana National Grid (EPSG:2136) | ✅ Live |
| 🗂️ **Top Navigation Bar & HUD** | Categorized header menu, Live Coordinate Inspector, and Map Controls | ✅ Live |
| 🎛️ **Overlays & HUD Visibility Menu** | Granular toggles for top bar inspector, bottom-left HUD, zoom controls, and legend | ✅ Live |
| 📊 **Toolbar Data Table Toggle** | Clean toolbar toggle without obstructive floating overlay buttons | ✅ Live |
| 🗺️ **Accurate Dynamic Legend** | Aligned with coordinate inspector; reflects exact points, lines, polygons, and active grids | ✅ Live |
| 📊 **CSV to Map** | Auto-detects `lat, lon` or `northing, easting` columns | ✅ Live |
| 📍 **KML / KMZ Importer** | Imports Google Earth Placemark points & LineStrings | ✅ Live |
| 🌐 **GeoJSON Manager** | Load and edit GeoJSON FeatureCollections | ✅ Live |
| 🇬🇭 **Ghana Grid Converter** | Interactive War Office EPSG:2136 calculator | ✅ Live |
| 🔍 **Data Inspector Table** | Search, filter, edit, or add spatial rows | ✅ Live |
| 🗺️ **Interactive Leaflet Canvas** | CARTO Dark, CARTO Light, OSM, Esri Satellite, OpenTopoMap | ✅ Live |
| 🎯 **Live Cursor HUD** | Real-time coordinate inspection under mouse cursor with 1-click copy | ✅ Live |
| 🌙 **Themes & Accessibility** | Dark Mode toggle and 4 custom theme palettes | ✅ Live |
| 📤 **Multi-Format Exports** | Export GeoJSON, KML, CSV, CodeToMap TS, SVG, PNG, Printable Cadastral A4, BibTeX | ✅ Live (v2.0.2) |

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
