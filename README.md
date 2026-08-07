# Tetteh-Apotey MapForge 🗺️

**Forge interactive, publication-ready maps from Python code, CSV, KML, and GeoJSON — with seamless Ghana Grid (EPSG:2136) transformation support**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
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
- [Research & Standards](#-research--standards)
- [System Architecture](#-system-architecture)
- [Project Structure & File Guide](#-project-structure--file-guide)
- [How to Run Locally](#-how-to-run-locally)
- [Ghana Grid Support (EPSG:2136)](#-ghana-grid-support-epsg2136)
- [Export Formats & Citations](#-export-formats--citations)
- [License & Citation](#-license--citation)

---

## 🎯 Overview

**MapForge** is a web application that transforms various geospatial data formats into interactive, publication-grade maps. Whether you are a data scientist pasting Python code (`matplotlib`/`folium`), a surveyor working with KML/KMZ files, a researcher analyzing CSV tables, or a geomatics engineer using Ghana Grid coordinates, MapForge provides a workspace to visualize, inspect, convert, and export your geospatial data.

### Key Highlights
- 📝 **Python Code to Map**: Paste Matplotlib/Folium code snippets (e.g. `clusters = [{"name": "Accra", "lat": 5.590, "lon": -0.182}, ...]`) and automatically generate maps with title, axes labels, and figure metadata extraction.
- 🇬🇭 **Ghana Grid Transverse Mercator (EPSG:2136)**: Converts between War Office Gold Coast Survey Feet/Meters and WGS84 Lat/Lon in real-time.
- 📊 **Multi-Format Processing**: Supports CSV, KML/KMZ, and GeoJSON with automatic coordinate detection.
- 🎛️ **Dual Hamburger Workspace Architecture**: Left drawer for features and data tools; Right drawer for version specs, author credentials, dark mode, themes, and settings.
- 📖 **Interactive User Guide**: Built-in 5-step guided walkthrough to teach all capabilities.
- 📤 **Publication-Ready Exports**: GeoJSON, KML, CSV, and BibTeX citations for research manuscripts.

---

## ✨ Features

| Feature | Description | Status |
|---------|-------------|--------|
| 📝 **Code to Map** | Parses Python `matplotlib`/`folium` cluster arrays and figures | ✅ Live |
| 📊 **CSV to Map** | Auto-detects `lat, lon` or `northing, easting` columns | ✅ Live |
| 📍 **KML / KMZ Importer** | Imports Google Earth Placemark points & LineStrings | ✅ Live |
| 🌐 **GeoJSON Manager** | Load and edit GeoJSON FeatureCollections | ✅ Live |
| 🇬🇭 **Ghana Grid Converter** | Interactive War Office EPSG:2136 calculator | ✅ Live |
| 🔍 **Data Inspector Table** | Search, filter, edit, or add spatial rows | ✅ Live |
| 🗺️ **Interactive Leaflet Canvas** | CARTO Dark, CARTO Light, OSM, Esri Satellite, OpenTopoMap | ✅ Live |
| 🎯 **Live Cursor HUD** | Real-time coordinate inspection under mouse cursor | ✅ Live |
| 🌙 **Themes & Accessibility** | Dark Mode toggle and 4 custom theme palettes | ✅ Live |
| 📤 **Export & BibTeX** | Export GeoJSON, KML, CSV, and manuscript citation | ✅ Live |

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
│ (Data Tools & Workspace)  │  │   │  (Quick Actions)  │       │ (Settings & Info)  │   │
│ - Code to Map             │──┼──>└─────────┬─────────┘<──────┼─ - Version & Author│   │
│ - CSV Uploader            │  │             │                 │  - Theme Palettes  │   │
│ - KML Importer            │  │             ▼                 │  - Dark Mode       │   │
│ - GeoJSON Manager         │  │   ┌───────────────────┐       │  - Research DOI    │   │
│ - Ghana Grid Converter    │  │   │   App State &     │       └────────────────────┘   │
│ - Data Inspector Table    │  │   │   Dataset Store   │                                │
└─────────────┬─────────────┘  │   └─────────┬─────────┘                                │
              │                │             │                                          │
              │                │             ▼                                          │
              ▼                │   ┌───────────────────┐                                │
┌───────────────────────────┐  │   │  Interactive Map  │                                │
│    Parsing & Transformation│  │   │  (Leaflet Canvas) │                                │
│ - proj4 (EPSG:2136)       │──┼──>│ - Custom Markers  │                                │
│ - Python AST/Regex Parser │  │   │ - Transect Lines  │                                │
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
├── package.json                # Dependencies, scripts, and package management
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
    │   └── exportMap.ts        # GeoJSON, KML, CSV export and BibTeX generators
    │
    └── components/
        ├── Header.tsx             # Top navigation header with badges & drawer triggers
        ├── LeftMenuDrawer.tsx     # Left hamburger drawer for workspace tools
        ├── RightMenuDrawer.tsx    # Right hamburger drawer for version, settings & links
        ├── InteractiveMap.tsx     # Interactive Leaflet map canvas with Live Cursor HUD
        ├── CodeToMapEditor.tsx    # Python Matplotlib code editor & parser UI
        ├── CSVUploader.tsx        # CSV dropzone and header mapping UI
        ├── KMLUploader.tsx        # KML/KMZ Google Earth parser UI
        ├── GeoJSONUploader.tsx    # GeoJSON FeatureCollection manager UI
        ├── GhanaGridConverter.tsx # Interactive EPSG:2136 coordinate calculator
        ├── DataPreviewTable.tsx   # Searchable, editable spatial data inspector table
        ├── UserGuideModal.tsx     # 5-step interactive onboarding modal guide
        └── ExportModal.tsx        # Multi-format export dialog with citation copy
```

### 📖 Detailed File Functionality Guide

#### Root & Configuration Files
- **`index.html`**: Primary HTML document. Injects Leaflet 1.9.4 CSS stylesheet and Google Fonts (`Fira Code`, `Plus Jakarta Sans`).
- **`metadata.json`**: Controls platform metadata (`name`: MapForge, capability flags).
- **`package.json`**: Lists all required runtime packages (`leaflet`, `proj4`, `html-to-image`, `lucide-react`, `motion`) and scripts.
- **`vite.config.ts`**: Configures Vite server, path aliases (`@/*`), and Tailwind CSS v4.

#### Core Source (`/src`)
- **`src/main.tsx`**: Mounts React 19 application into `div#root`.
- **`src/App.tsx`**: Root application component orchestrating overall state (active dataset, selected point, open panels, modals, settings, and theme application).
- **`src/types.ts`**: Defines TypeScript interfaces (`MapDataset`, `MapPoint`, `MapLine`, `AppSettings`, `GhanaGridConversionResult`, `ResearchMetadata`).
- **`src/index.css`**: Configures Tailwind CSS `@import "tailwindcss";` and custom Leaflet popups styling.

#### Data & Utilities (`/src/data` & `/src/utils`)
- **`src/data/sampleDatasets.ts`**: Contains sample datasets: Python matplotlib script with Ghana validation clusters (Accra to Bui), Ghana Grid Survey Feet CSV, WGS84 CSV, and KML placemarks.
- **`src/utils/ghanaGrid.ts`**: Authoritative coordinate transformation engine using `proj4` registered with `EPSG:2136` parameters. Provides `ghanaGridToWGS84()` and `wgs84ToGhanaGrid()`.
- **`src/utils/parsers.ts`**: Parses raw text inputs into standard `MapDataset` structures:
  - `parsePythonCode()`: Uses regex and JSON repair to extract Python dict arrays (`clusters = [...]`), titles (`ax.set_title`), and `savefig` filenames.
  - `parseCSV()`: Parses CSV text, auto-detecting Lat/Lon vs. Northing/Easting columns.
  - `parseKML()`: Parses XML Placemarks and LineStrings into coordinates.
  - `parseGeoJSON()`: Reads GeoJSON Point and LineString features.
- **`src/utils/exportMap.ts`**: Utilities for file downloads (`exportToGeoJSON`, `exportToKML`, `exportToCSV`) and manuscript BibTeX citation generation.

#### UI Components (`/src/components`)
- **`Header.tsx`**: Top header displaying active dataset info, quick actions, theme toggle, and triggers for Left & Right hamburger drawers.
- **`LeftMenuDrawer.tsx`**: Sliding drawer from left containing feature tools navigation (Code to Map, CSV, Ghana Grid, KML, GeoJSON, Data Inspector, Styling).
- **`RightMenuDrawer.tsx`**: Sliding drawer from right displaying Version specifications, Author credentials (Isaac Tetteh-Apotey), Theme palette switcher, Dark Mode, and Research DOI link.
- **`InteractiveMap.tsx`**: Core Leaflet map component with custom styled markers, popups, recenter controls, basemap switcher (CARTO Dark, CARTO Light, OSM, Esri, Topo), and bottom Live Cursor HUD displaying exact coordinates.
- **`CodeToMapEditor.tsx`**: Monospaced Python editor panel with instant map generation and error feedback.
- **`CSVUploader.tsx`**: CSV drag-and-drop file upload with column detection and live text preview.
- **`KMLUploader.tsx`**: KML file importer and XML viewer.
- **`GeoJSONUploader.tsx`**: GeoJSON code editor and file upload handler.
- **`GhanaGridConverter.tsx`**: Interactive coordinate conversion calculator for EPSG:2136 with preset survey marks.
- **`DataPreviewTable.tsx`**: Interactive table allowing searching, editing names/coordinates, deleting rows, and adding new points.
- **`UserGuideModal.tsx`**: Guided 5-step modal explaining how to use every feature with code snippets.
- **`ExportModal.tsx`**: Modal for downloading map files in GeoJSON, KML, or CSV format, and copying BibTeX citations.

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
