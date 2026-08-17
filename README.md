# MapForge 🗺️

**Forge interactive, publication-ready maps from Python code, CSV, KML, and GeoJSON — with seamless Ghana Grid (EPSG:2136) transformation support & Spatial Drawing Suite**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/badge/Version-1.6.4-amber.svg)](https://github.com/life2allsofts/MapForge)
[![React](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Leaflet](https://img.shields.io/badge/Leaflet-GIS_Mapping-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Proj4js](https://img.shields.io/badge/Proj4js-Ghana_Grid-0055FF?style=for-the-badge)](https://github.com/proj4js/proj4js)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)

> 🎓 **Research-Backed**: Built on peer-reviewed research by Isaac Tetteh-Apotey (Geomatics Engineer & Software Developer)

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Dual Grid Overlays: Geo & Ghana National Grid (v1.6.4)](#-dual-grid-overlays-geo--ghana-national-grid-v164)
- [Spatial Drawing Suite](#-spatial-drawing-suite)
- [Extensible Top Navigation Bar (v1.6.4)](#-extensible-top-navigation-bar-v164)
- [Research & Standards](#-research--standards)
- [System Architecture](#-system-architecture)
- [Project Structure & File Guide](#-project-structure--file-guide)
- [How to Run Locally](#-how-to-run-locally)
- [Ghana Grid Support (EPSG:2136)](#-ghana-grid-support-epsg2136)
- [Export Formats & Citations](#-export-formats--citations)
- [License & Citation](#-license--citation)

---

## 🎯 Overview

**MapForge** is a web application that transforms various geospatial data formats into interactive, publication-grade maps. Whether you are a data scientist pasting Python code (`matplotlib`/`folium`), a surveyor working with KML/KMZ files, a researcher analyzing CSV tables, or a geomatics engineer using Ghana Grid coordinates, MapForge provides a workspace to visualize, inspect, convert, draw, and export your geospatial data.

### Key Highlights
- 📝 **Python Code to Map**: Paste Matplotlib/Folium code snippets (e.g. `clusters = [{"name": "Accra", "lat": 5.590, "lon": -0.182}, ...]`) and automatically generate maps with title, axes labels, and figure metadata extraction.
- ✏️ **Spatial Drawing Suite**: Add points with custom labels, draw line transects with live distance meters, create auto-closing polygons with area calculation, sketch freehand curves, and perform step-by-step undo/redo.
- 🇬🇭 **Ghana Grid Transverse Mercator (EPSG:2136)**: Converts between War Office Gold Coast Survey Feet/Meters and WGS84 Lat/Lon in real-time.
- 🌐 **Dual Independent Grid Overlays (v1.6.4)**: Toggle Geo Grid (WGS84 Lat/Lon) and Ghana National Grid lines with non-overlapping Northing (`N`) and Easting (`E`) boundary badges.
- 🗂️ **Extensible Top Menu Bar (v1.6.4)**: Full-featured horizontal menu bar with working dropdowns for Data & Imports, Drawing Suite, Grid & Coordinates, Map Style, Data Table toggle, and Export Options.
- 📊 **Streamlined Data Table & Legend UX (v1.6.4)**: Toggle the Data Table directly from the toolbar without floating obstructive expand buttons, and an aligned map legend that reflects exact map features.
- 🎛️ **Dual Hamburger Workspace Architecture**: Left drawer for features and data tools; Right drawer with an All-Tools Directory, version specs, author credentials, dark mode, themes, and settings.
- 📖 **Interactive User Guide**: Built-in guided walkthrough accessible directly from the main header navigation.
- 📤 **Publication-Ready Exports**: GeoJSON, KML, CSV, CodeToMap TS, SVG Vector graphics, high-res PNG, and BibTeX citations for research manuscripts.

---

## ✨ Features

| Feature | Description | Status |
|---------|-------------|--------|
| 📝 **Code to Map** | Parses Python `matplotlib`/`folium` cluster arrays and figures | ✅ Live |
| ✏️ **Spatial Drawing Suite** | Interactive Point, Line, Polygon, and Freehand tools with Undo/Redo | ✅ Live |
| 🌐 **Dual Grid Line Overlays** | Independent toggles for Geo (Lat/Lon) and Ghana National Grid (EPSG:2136) | ✅ Live (v1.6.4) |
| 🗂️ **Top Navigation Bar** | Working categorized header menu with direct tool triggers | ✅ Live (v1.6.4) |
| 📊 **Toolbar Data Table Toggle** | Clean toolbar toggle without obstructive floating overlay buttons | ✅ Live (v1.6.4) |
| 🗺️ **Accurate Dynamic Legend** | Aligned with coordinate inspector; reflects exact points, lines, polygons, and active grids | ✅ Live (v1.6.4) |
| 📊 **CSV to Map** | Auto-detects `lat, lon` or `northing, easting` columns | ✅ Live |
| 📍 **KML / KMZ Importer** | Imports Google Earth Placemark points & LineStrings | ✅ Live |
| 🌐 **GeoJSON Manager** | Load and edit GeoJSON FeatureCollections | ✅ Live |
| 🇬🇭 **Ghana Grid Converter** | Interactive War Office EPSG:2136 calculator | ✅ Live |
| 🔍 **Data Inspector Table** | Search, filter, edit, or add spatial rows | ✅ Live |
| 🗺️ **Interactive Leaflet Canvas** | CARTO Dark, CARTO Light, OSM, Esri Satellite, OpenTopoMap | ✅ Live |
| 🎯 **Live Cursor HUD** | Real-time coordinate inspection under mouse cursor | ✅ Live |
| 🌙 **Themes & Accessibility** | Dark Mode toggle and 4 custom theme palettes | ✅ Live |
| 📤 **Multi-Format Exports** | Export GeoJSON, KML, CSV, CodeToMap TS, SVG, PNG, BibTeX | ✅ Live |

---

## 🌐 Dual Grid Overlays: Geo & Ghana National Grid (v1.6.4)

MapForge v1.6.4 introduces independent, simultaneous grid line visualization:

1. **Geo Grid (WGS84 Lat/Lon)**:
   - Dynamic degree graticule lines rendered in sky cyan.
   - Latitude labels placed along the **left viewport edge** (e.g., `5.5900°N`).
   - Longitude labels placed along the **top viewport edge** (e.g., `0.1820°W`).

2. **Ghana National Grid (EPSG:2136 War Office Foot Grid)**:
   - Metric/Foot projection grid lines rendered in gold/amber.
   - Northing grid lines with labels along the **right viewport edge** suffixed with **`N`** (e.g., `210,000 N`).
   - Easting grid lines with labels along the **bottom viewport edge** suffixed with **`E`** (e.g., `1,180,000 E`).

3. **Zero Visual Overlap**: Labels are engineered on distinct view edges (Left/Top for Geo, Right/Bottom for Ghana Grid) to ensure crystal-clear cartographic legibility when both overlays are enabled.

4. **Multi-Point Toggling**:
   - Floating Quick-Grid button on map canvas (top-right controls).
   - Dedicated menu options under **Grid & Coordinates** in the Top Menu Bar.
   - Independent toggles in the Right Drawer Settings panel.

---

## ✏️ Spatial Drawing Suite

MapForge includes an interactive spatial drawing toolbar anchored on the map canvas and top navigation menu:

1. **Point Marker Tool**: Click anywhere on the map canvas to place a labeled marker point and specify custom point labels.
2. **Line Transect Tool**: Click two or more vertices to construct line strings. Includes real-time geodesic segment distance measurements.
3. **Polygon Area Tool**: Click multiple points to bound an area. Moving near the origin point prompts an auto-close modal dialog to finalize the polygon with semi-transparent color fill.
4. **Freehand Pencil Tool**: Hold and drag the mouse cursor freely across the canvas to record smooth sketch lines.
5. **Undo / Redo History**: Seamlessly step backward (`Ctrl+Z`) or forward (`Ctrl+Y`) through active drawing vertices without losing progress.

---

## 🗂️ Extensible Top Navigation Bar (v1.6.4)

The Top Menu Bar organizes key platform tools into non-clipped, floating dropdown menus with direct action handlers:
- **Data & Imports**: Quick launch for Python Code to Map, CSV Uploader, KML Importer, and GeoJSON Manager. Automatically opens the left workspace panel.
- **Drawing Suite**: Direct activation of Point Marker Tool, Line Transect Tool, Polygon Area Tool, Freehand Pencil, Coordinate Entry, and Clear Canvas.
- **Grid & Coordinates**: Ghana Grid EPSG:2136 converter, manual coordinate entry, and dual Geo / Ghana Grid toggles.
- **Data Table**: Direct toggle for the interactive Data Inspector Table.
- **Map Style**: Instant basemap layer selector (CARTO Dark, CARTO Light, OSM, Esri Satellite, OpenTopoMap) and Dark/Light UI theme toggle.
- **Export Options**: Launch the multi-format export dialog.
- *(Note: Interactive User Guide is located in the main top header bar for consistent access).*
- **Hide / Show Bar**: Click "Hide Bar" or the "Menu Bar" toggle button in the header to expand maximum map viewport height.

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
├── package.json                # Dependencies, scripts, and version (1.6.2)
├── tsconfig.json               # TypeScript compiler configuration
├── vite.config.ts              # Vite bundler setup and aliases
└── src/
    ├── main.tsx                # React root renderer
    ├── App.tsx                 # Main application state and workspace layout
    ├── index.css               # Global CSS styles with Tailwind CSS directives
    ├── types.ts                # Central TypeScript definitions and interfaces
    │
    ├── data/
    │   └── sampleDatasets.ts   # Preloaded Python code, CSV, KML, and GeoJSON samples
    │
    ├── utils/
    │   ├── ghanaGrid.ts        # EPSG:2136 War Office Transverse Mercator proj4 engine
    │   ├── parsers.ts          # Python, CSV, KML, and GeoJSON text parsers
    │   └── exportMap.ts        # GeoJSON, KML, CSV, TS Code, SVG, and BibTeX generators
    │
    └── components/
        ├── Header.tsx             # Top navigation header with badges & menu bar trigger
        ├── TopMenuBar.tsx         # Extensible top navigation bar with dropdown menus
        ├── LeftMenuDrawer.tsx     # Left hamburger drawer for workspace tools
        ├── RightMenuDrawer.tsx    # Right hamburger drawer with all-tools directory
        ├── InteractiveMap.tsx     # Leaflet map with Spatial Drawing Suite & Grid Overlay
        ├── CodeToMapEditor.tsx    # Python Matplotlib code editor & parser UI
        ├── CSVUploader.tsx        # CSV dropzone and header mapping UI
        ├── KMLUploader.tsx        # KML/KMZ Google Earth parser UI
        ├── GeoJSONUploader.tsx    # GeoJSON FeatureCollection manager UI
        ├── GhanaGridConverter.tsx # Interactive EPSG:2136 coordinate calculator
        ├── DataPreviewTable.tsx   # Searchable, editable spatial data inspector table
        ├── UserGuideModal.tsx     # 5-step interactive onboarding modal guide (v1.6.2)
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
