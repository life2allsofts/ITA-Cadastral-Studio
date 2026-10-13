# MapForge & Cadastral Studio (v3.3.2) — Technical Design, Architecture & Testing Guide

---

## 1. Executive Summary

**MapForge** is an advanced Web GIS and professional **Cadastral Plan & Surveying CAD Studio** engineered to bridge the desktop-mobile and GIS-CAD divide in geospatial surveying, land administration, and cartography. 

Historically, geomatics engineers and licensed surveyors across Ghana and West Africa relied on heavyweight desktop CAD suites (AutoCAD, Civil 3D, Carlson Survey) or desktop GIS (ArcGIS, QGIS) alongside standalone coordinate transformation utilities to draft statutory site plans for the **Lands Commission (Survey and Mapping Division)**. 

MapForge v3.3.2 establishes the **Statutory Lands Commission Site Plan Generator** as the **primary use of the application**, with Web GIS and CAD Studio as secondary tools:
1. **Fully Adjustable Corner-Pull Plan Data Table (v3.3.2):** The Plan Data Table on the site plan is adjustable by clicking and pulling any corner (top-right, top-left, bottom-right, bottom-left). The whole table, figures, rows, columns, and text heights automatically adjust proportionally, fitting neatly within two 1,000 ft grid intervals.
2. **Statutory Lands Commission Site Plan Generator as Primary Application (v3.3.0):** The app architecture is redesigned so the Statutory Lands Commission Site Plan Generator shows first upon launch. The top header prominently features the mode switcher: `Site Plan Generator | GIS Map | Cadastral Studio`.
2. **Interactive Startup User Guide with Preference Persistence (v3.3.0):** Greets every user on startup and explains the two uses of the application (Primary: Statutory Site Plan Generator; Secondary: Web GIS & CAD Studio), quoting the official identity from the README. Features a persistent `Do not show again on startup` toggle stored in `localStorage` (`mapforge_hide_guide_on_startup`).
3. **Dedicated Site Plan Generator Launcher Window (v3.3.0):** A dedicated dialog window allowing users to import CSV or enter coordinates manually strictly in the format `Northings, Eastings, Label` (Ghana Grid EPSG:2136 survey feet). Supports comma, tab, space, or semicolon separated columns with or without headers, multi-line paste parser, regional pillar prefix stamper (`SGGA B1258/26`, `SGGA.C3335/26`, `SGA 105/26`), sample plot loader, and pre-generation target sheet configuration (Paper Size: A4–A0, Scale Ratio: 1:1,250–1:10,000).
4. **Separated from GIS Map but Connected via Area Polygon Tool (v3.3.0):** The Site Plan Generator operates independently of the Leaflet GIS Map for clean cadastral drafting. Clicking the **Area Polygon Tool** smoothly opens the GIS Map with the polygon tool armed. Delineating a parcel on satellite imagery and clicking **Generate Cadastral Plan** converts the vertices into Ghana Grid coordinates and immediately loads the Statutory Site Plan.
5. **Regional Number Replacement & Corner Beacon Label Editor (v3.2.9):** In official Ghanaian Cadastral plans (e.g. for corner beacon `SGGA B1258/26/1`), `SGGA B1258/26` represents the statutory Regional Number (Pillar Prefix). The Details tab features a dedicated control to replace the regional prefix across all corners with 1-click batch application (`Apply to All`) alongside presets (`SGGA B1258/26`, `SGGA.C3335/26`, `SGGA G4250/24`, `SGA 105/26`). Includes a dedicated corner beacon editor for direct label customization for points imported from CSV or drafted with the Polygon Area Tool, synchronizing in real time across the Site Plan, Plan Data Schedule, Diagram of Survey, and exports.
6. **Interactive & Movable Diagram of Survey Elements (v3.2.9):** The control station base, parcel polygon, closure station, and station/corner labels in the Diagram of Survey (Not to Scale) are all independently draggable. Moving the Control Point shifts all radiation rays along with its base while the plot remains stationary, preventing radiation rays from obstructing the closure check line when oriented along similar azimuth lines. Includes a 1-click reset action to restore default mathematical layout geometry.
7. **Statutory Outward Site Plan Corner Label Alignment (v3.2.9):** Corner beacon labels on the site plan canvas are automatically positioned with a default radial offset distance equal to the text height (`10px`). Dynamic text anchor (`start`/`middle`/`end`) and baseline (`hanging`/`central`/`alphabetic`) positioning oriented outward from the parcel centroid guarantees corner labels never enter the parcel interior.
8. **Boundary Line Styles & Statutory Inset Edging Ribbon (v3.2.9):** Connect parcel corners with **Normal (Solid)**, statutory **Peg & Dot** (`peg 7.5, gap 2.5, dot 1.8, gap 2.5`), or **Dashed** line styles in black (`#000000`). Statutory edge is rendered via a parallel inward offset polygon into the plot in red (`#ef4444`), producing the authentic Ghanaian pink/red edged ribbon boundary with configurable offset distance (1.5px to 7.0px).
9. **Diagram of Survey (Not to Scale) with Radiation and Double-Arrow Closure Rays (v3.2.7):** Standard Ghanaian Cadastral Diagram of Survey generation directly from CSV imports and interactive Polygon Area tools. Features precision radiation rays radiating from the Control Station (Base / Radiation Origin) to each plot corner beacon with statutory Whole Circle Bearings and ground distances in survey feet, plus a closure check ray to the closure check station rendered with official double arrowheads (`<<` / `>>`), bearing, and distance in feet. Stations and rays are positioned according to their approximate real-world directions. Supports manual coordinate imputation or point selection, 3 flexible view modes (Site Plan Only, Diagram of Survey, Side-by-Side), and AutoCAD DXF/DWG `DIAGRAM_OF_SURVEY` layer export.
10. **Statutory Approved & Licensed Surveyor Column Alignment (v3.2.7):** Precision formatting for Approved Section (`.......................................` / `Regional Surveyor, GAR` with GAR beside title / `For Director of Surveys` in Title Case) with dynamic column bounding and text scaling preventing any text overlap in PDF/Print and DXF/DWG exports.
7. **Selective AutoCAD DXF & Native DWG Layer Export with Clean Zoom-to-Fit (v3.2.8):** Toggle layers prior to export, with distant control stations excluded by default so AutoCAD `ZOOM EXTENTS` immediately frames the parcel.
8. **Standard Windows Application Window Title Bar & Dedicated Top-Right Close Button (v3.2.6):** Pinned Windows-standard close button (`hover:bg-red-600 hover:text-white`) positioned strictly at the top-right corner of the Cadastral Plan Generator dialog, distinct from the tool icons, with native `Escape` key close handling.
9. **Statutory 3-Column Footer Non-Overlapping DWG & DXF Placement (v3.2.6):** Exact 5 statutory bounded lines matching Lands Commission standards with native binary DWG alignment points (`txt.alignmentPoint = new XYZ(x, y, 0)`).
10. **Statutory 1,000 ft Cadastral Grid Interval Standardization & Paper Multi-Cell Auto-Framing (v3.2.6):** Standardized Ghanaian Lands Commission 1,000 ft default grid interval with symmetric multi-cell framing tailored to paper formats.
6. **Professional Road Reservation & Right-of-Way System (v3.2.2):** Define roadways along any parcel boundary with custom per-side widths, inner right-of-way deductions, outer road frontage, parallel offset vectors, dashed centerlines, live net area recalculation, and AutoCAD DXF `ROADS` layer export.
7. **Real-Time Auto-Save & Session Persistence (v3.2.1):** Continuous background state synchronization to `localStorage` ensuring zero data loss upon accidental page refreshes.
8. **Full-Featured Surveying CAD Canvas:** Complete with grid snapping (1,000 ft / 500 ft / 100 ft), vertex snapping, live distance measurements, boundary polylines, movable beacons, and pan/zoom navigation.
9. **Advanced CAD Modification & OSNAP Suite:** Move, Copy, Rotate around base points, Trim lines at intersecting boundaries, Extend lines to targets, Offset / Setbacks, Split lines with intermediate beacons, Join connected segments, plus visual Object Snaps (Endpoints 🟩, Midpoints 🔺, Intersections ❌, Polar Tracking 🔶 at $15^\circ/30^\circ/45^\circ/90^\circ$).
10. **COGO & Traverse Surveying Engine:** Forward traverse radiation ($dE = \text{Dist} \cdot \sin(\theta)$, $dN = \text{Dist} \cdot \cos(\theta)$), inverse bearing and distance calculations with back-bearings, Bowditch (Compass) Rule traverse closure adjustment, 50 ft statutory road setbacks, and proportional parcel subdivisions.
11. **AutoCAD DXF Interoperability:** Full bidirectional export and import of standard AutoCAD R12 ASCII DXF files with structured survey layers (`SURVEY_BOUNDARY`, `BEACONS`, `BEACON_LABELS`, `BEARINGS_DISTANCES`, `GRID_NET`, `SETBACKS_BUFFERS`, `ROADS`).
12. **Statutory Cadastral Site Plan Studio (A4–A0 with Scale Grid Controls):** Standard site plans featuring dynamic scale selector ($1:1,250$ to $1:100,000$), automatic grid interval calibration, custom starting/ending Eastings and Northings ($E_{\min}, E_{\max}, N_{\min}, N_{\max}$), paper size auto-centralization (3-step extent, centroid, and grid intersection math), movable True North arrow, movable boundary data table with custom distance decimal precision and DMS/DM bearing formatting, movable grid text annotations with grid line extensions, and editable licensed surveyor marginalia.
13. **Ghana Town & Locality Geocoding Search (`MapSearchBar`, v3.1.8):** Instant geocoding and smooth bounding-box zoom for Ghanaian towns and communities (Tema, Mankessim, Dawhenya, Dodowa, Accra, Kumasi, Prampram, Aburi, Kasoa, Cape Coast, Takoradi, Tamale, etc.) with animated coordinate pins, recent search history, and browser geolocation.
14. **Cadastral Canvas Transition & Crash Hardening (v3.1.8):** Error boundary wrapper (`ErrorBoundary.tsx`) and strict dataset metadata/perimeter safety preventing blank-screen crash states.
15. **Z-Index & Stacking Layer Hierarchy (v3.1.7):** Explicit stacking hierarchy (`Header z-50` > `Top Navigation Bar z-30` > `Dropdowns z-[100]`), resolving menu clipping beneath secondary navigation bars and guaranteeing unobstructed popover rendering.
16. **Mobile-First Header & Consolidated Drawer Architecture (v3.1.7):** Clean, uncrowded header layout with duplicate actions removed. Full tools and spatial inquiry suites are centralized into dedicated slide-out drawers (`LeftMenuDrawer` & `RightMenuDrawer`), keeping top-right settings easily accessible without horizontal clipping.
17. **Interactive Building Corner Coordinate Extraction (`coord_extract`):** Crosshair probing of building corners and map features to extract Ghana National Grid (EPSG:2136) Eastings/Northings in survey feet and meters and WGS84 coordinates with 1-click copying and `+ Add to Dataset` point generation.
18. **Live Precision Area Measurement Suite (`measure_area`):** Real-time polygon drafting with floating HUD displaying Acres (4 decimal places), Square Feet, Square Meters, Hectares, Perches, and Perimeter in Feet and Meters with Undo/Redo (`Ctrl+Z`/`Ctrl+Y`) and Save Polygon actions.
19. **Cadastral Canvas Mouse Scroll Zoom & Mobile Auto-Fit:** Smooth scroll wheel zooming on the plan preview canvas, responsive minimum complete view on mobile with 0 clipping, and touch long-press (450ms with haptics) for on-the-fly beacon label editing and repositioning.
20. **Dual Mode Architecture & High-Resolution Tile Management:** Seamless toggle between **Web GIS Mode** (OpenStreetMap default, satellite imagery with zoom/resolution limit guards) and **Cadastral Studio (CAD)**.
21. **Empirically Validated EPSG:2136 Engine:** Based on published research by **Isaac Tetteh-Apotey** (*"Bridging the Desktop-Mobile Divide: Regional Optimization of Ghana's National Grid for Mobile and Web Applications"*, **DOI: [10.5281/zenodo.18133088](https://zenodo.org/doi/10.5281/zenodo.18133088)**).

---

## 2. Table of Contents

- [1. Executive Summary](#1-executive-summary)
- [2. Table of Contents](#2-table-of-contents)
- [3. Detailed Project Structure & File Directory](#3-detailed-project-structure--file-directory)
- [4. System Architecture & Mermaid Diagrams](#4-system-architecture--mermaid-diagrams)
  - [4.1 High-Level Dual-Mode Application Architecture](#41-high-level-dual-mode-application-architecture)
  - [4.2 Coordinate Transformation Pipeline (EPSG:2136 War Office TM)](#42-coordinate-transformation-pipeline-epsg2136-war-office-tm)
  - [4.3 COGO & Bowditch Compass Rule Adjustment Flow](#43-cogo--bowditch-compass-rule-adjustment-flow)
  - [4.4 DXF CAD Generation & Ingestion Lifecycle](#44-dxf-cad-generation--ingestion-lifecycle)
- [5. How Each File in the Codebase Operates](#5-how-each-file-in-the-codebase-operates)
- [6. How to Run the Application Locally](#6-how-to-run-the-application-locally)
- [7. Production Build & Deployment Guide](#7-production-build--deployment-guide)
- [8. Evolutionary Project History (v1.0.0 to v3.0.0)](#8-evolutionary-project-history-v100-to-v300)
- [9. Future Development Roadmap](#9-future-development-roadmap)
- [10. Challenges Encountered & Mitigation Strategies](#10-challenges-encountered--mitigation-strategies)
- [11. Testing & Quality Assurance Suite](#11-testing--quality-assurance-suite)

---

## 3. Detailed Project Structure & File Directory

```text
MapForge/
├── .env.example                          # Environment variable configuration template
├── index.html                            # Main HTML5 entry point and viewport setup
├── package.json                          # NPM dependencies, scripts, and Vitest configuration
├── tsconfig.json                         # TypeScript compiler configuration
├── tsconfig.node.json                    # Node-specific TypeScript compiler configuration
├── vite.config.ts                        # Vite bundler configuration with Tailwind CSS plugin
├── metadata.json                         # AI Studio platform capabilities & permissions
├── README.md                             # Comprehensive project overview & user guide
├── doc/
│   └── Design-And-Testing.md             # Technical design, architectural diagrams, & test guide
├── tests/                                # Automated Vitest test suite
│   ├── ghanaGrid.test.ts                 # EPSG:2136 & WGS84 coordinate transformations
│   ├── cadastralPlan.test.ts             # Bearing, distance, area, 4-grid intersections
│   ├── cogoTraverse.test.ts              # Radiation, Bowditch adjustment, setbacks, subdivision
│   ├── dxfCad.test.ts                    # DXF R12 export & import parser validation
│   ├── elevationProfile.test.ts          # Chainage, slope gradient, & terrain cross-sections
│   └── parsers.test.ts                   # Python code, CSV, GeoJSON, and KML parsers
└── src/
    ├── main.tsx                          # React 19 application mounting point
    ├── App.tsx                           # Master root state container (AppMode, datasets, cadProject)
    ├── index.css                         # Global styling & Tailwind CSS directives
    ├── types.ts                          # Global types for GIS datasets, points, lines, research
    ├── types/
    │   └── cadSurveyTypes.ts             # Specialized CAD, COGO, Beacon, Layer, & Traverse types
    ├── components/
    │   ├── Header.tsx                    # Compact top bar with Dual-Mode switcher (GIS / CAD)
    │   ├── InteractiveMap.tsx            # Leaflet map canvas with satellite tiles & layer rendering
    │   ├── TopNavigationMenu.tsx         # GIS mode categorized drop-down menus
    │   ├── LeftMenuDrawer.tsx            # GIS data manager, CSV importer, & coordinate tools
    │   ├── RightMenuDrawer.tsx           # GIS drawing tools, style customization, & export drawers
    │   ├── FloatingDrawingToolbar.tsx    # On-canvas floating drawing tools (point, line, polygon)
    │   ├── DualGridOverlay.tsx           # WGS84 & Ghana Grid map overlay lines & edge badges
    │   ├── UserGuideModal.tsx            # Interactive step-by-step user onboarding guide
    │   ├── cad/                          # CAD-like Surveying Studio (v3.0.0)
    │   │   ├── CadastralStudioWorkspace.tsx # Primary CAD layout assembling canvas, toolbars, terminal
    │   │   ├── CadTopMenu.tsx            # Top CAD menu bar (File, Draw, COGO, Tools, Help)
    │   │   ├── CadCanvas.tsx             # Interactive SVG vector CAD drafting workspace
    │   │   ├── CadLeftPanel.tsx          # Tool selector & active tool parameter configuration
    │   │   ├── CadRightSchedule.tsx      # Boundary schedule table & multi-unit area calculator
    │   │   └── CadTerminal.tsx           # Surveyor CLI command line with command executor
    │   └── cadastral/                    # Statutory Lands Commission Site Plan Generator
    │       ├── CadastralPlanModal.tsx    # A4/A3 site plan modal with print & export actions
    │       ├── CadastralPlanCanvas.tsx   # SVG renderer for statutory site plans (4 grid lines, stamps)
    │       ├── CadastralPlanHeader.tsx   # Locality, client, title, & scale controls
    │       ├── CadastralPlanSidebar.tsx  # Beacon management, regional surveyor selector, tie lines
    │       ├── CadastralInquiryModal.tsx # Interactive spatial measurement & area/volume inquiry
    │       └── CadastralCsvImportModal.tsx # CSV parsing wizard with northing/easting/beacon mapping
    └── utils/
        ├── ghanaGrid.ts                  # War Office Transverse Mercator EPSG:2136 math engine
        ├── cadastralPlan.ts              # Whole Circle Bearing (WCB), Shoelace area, auto-grid box
        ├── cogoTraverse.ts               # COGO radiation, Bowditch adjustment, setbacks, parcel slicing
        ├── dxfCad.ts                     # AutoCAD R12 ASCII DXF generator and entity parser
        ├── elevationProfile.ts           # Chainage stationing and terrain slope transects
        ├── parsers.ts                    # Python matplotlib code parser, CSV, KML, GeoJSON
        └── exportMap.ts                  # SVG, PNG, GeoJSON, KML, CSV, and BibTeX exporters
```

---

## 4. System Architecture & Mermaid Diagrams

### 4.1 High-Level Dual-Mode Application Architecture

```mermaid
graph TD
    User([User / Surveyor]) --> Header[Header Component]
    Header --> ModeSwitch{App Mode Switcher}
    
    ModeSwitch -->|appMode === 'gis'| GIS[Web GIS Workspace]
    ModeSwitch -->|appMode === 'cad'| CAD[Cadastral Studio CAD Workspace]
    
    subgraph Web GIS Mode
        GIS --> LeafletMap[InteractiveMap - Leaflet Canvas]
        GIS --> TopNav[TopNavigationMenu]
        GIS --> LeftDrawer[LeftMenuDrawer - Data Importer]
        GIS --> RightDrawer[RightMenuDrawer - Layers & Styles]
        GIS --> FloatingToolbar[FloatingDrawingToolbar]
        GIS --> DualGrid[DualGridOverlay - EPSG:2136 & WGS84]
        GIS --> CadastralModal[CadastralPlanModal - A4 Lands Commission Print]
    end
    
    subgraph Cadastral Studio CAD Mode
        CAD --> CadTop[CadTopMenu - File / Draw / COGO / Tools]
        CAD --> CadCanvas[CadCanvas - Vector Precision SVG Engine]
        CAD --> CadLeft[CadLeftPanel - Tool Controls & COGO Parameters]
        CAD --> CadRight[CadRightSchedule - Boundary Schedule & Area Inspector]
        CAD --> CadTerm[CadTerminal - Surveyor CLI Terminal]
    end
    
    subgraph Shared Core Engines
        LeafletMap & CadCanvas --> ProjEngine[ghanaGrid.ts - EPSG:2136 Engine]
        CadCanvas & CadastralModal --> CogoEngine[cogoTraverse.ts - COGO & Bowditch]
        CadCanvas & CadastralModal --> CadPlanEngine[cadastralPlan.ts - Bearings & 4-Grid Box]
        CadCanvas --> DxfEngine[dxfCad.ts - DXF R12 Exporter/Parser]
        CadCanvas --> ElevEngine[elevationProfile.ts - Terrain Transects]
        LeftDrawer & CadTop --> ParsersEngine[parsers.ts - Python / CSV / KML / GeoJSON]
    end
```

---

### 4.2 Coordinate Transformation Pipeline (EPSG:2136 War Office TM)

```mermaid
flowchart LR
    Input[Input Coordinates: CSV / Python / CAD] --> Detect{detectCoordinateType}
    
    Detect -->|WGS84 Lat / Lon| WGS2Grid[wgs84ToGhanaGrid]
    Detect -->|Ghana Grid Survey Feet| Grid2WGS[ghanaGridToWGS84]
    Detect -->|Ghana Grid Metric| Metric2WGS[Metric to WGS84]
    
    subgraph EPSG:2136 War Office TM Definition
        WGS2Grid --> Proj4TM[Proj.4 Transverse Mercator]
        Grid2WGS --> Proj4TM
        Proj4TM --> ScaleFactor[k = 0.99975]
        Proj4TM --> FalseEasting[x_0 = 900,000 Gold Coast Feet / 274,319.739 m]
        Proj4TM --> DatumShift[towgs84 = -199, 32, 322]
        Proj4TM --> FootRatio[1 Survey Foot = 0.3047997101815088 m]
    end
    
    Proj4TM --> DualOutput[Dual Coordinate Object: Lat/Lon + EastingFt/NorthingFt + EastingM/NorthingM]
    DualOutput --> RenderCanvas[Render to Leaflet / CAD Canvas / Site Plan]
```

---

### 4.3 COGO & Bowditch Compass Rule Adjustment Flow

```mermaid
sequenceDiagram
    autonumber
    actor Surveyor
    participant Terminal as CadTerminal / CadLeftPanel
    participant COGO as cogoTraverse.ts
    participant State as App State (CadProject)
    participant Canvas as CadCanvas
    participant Table as CadRightSchedule

    Surveyor->>Terminal: Enter traverse stations: (Bearing DMS, Distance Ft)
    Terminal->>COGO: calculateTraverseRadiation()
    COGO-->>Terminal: Computed raw Easting & Northing for each station
    
    Surveyor->>Terminal: Execute BOWDITCH adjustment command
    Terminal->>COGO: calculateBowditchAdjustment(stations, startE, startN)
    
    Note over COGO: Linear Misclosure = sqrt(dE^2 + dN^2)<br/>Precision = TotalPerimeter / Misclosure (e.g. 1:15,000)<br/>Corr_i = - (Dist_cum / TotalDist) * Misclosure
    
    COGO-->>Terminal: TraverseMisclosureResult (adjusted coords, precision ratio)
    Terminal->>State: Update CadProject beacons and parcels
    State->>Canvas: Re-render adjusted boundary polygon & beacon points
    State->>Table: Refresh live boundary schedule (WCB, Distances, Acreage)
```

---

### 4.4 DXF CAD Generation & Ingestion Lifecycle

```mermaid
flowchart TD
    subgraph Export Workflow
        ProjectState[CadProject State: Beacons, Parcels, Lines, Annotations] --> DXFGen[exportProjectToDXF]
        DXFGen --> HeaderSec[DXF HEADER: AC1009 R12 + INSUNITS: Feet]
        DXFGen --> TablesSec[DXF TABLES: Layers & Layer Colors]
        DXFGen --> EntitiesSec[DXF ENTITIES: POINT, TEXT, LINE, LWPOLYLINE]
        EntitiesSec --> LayerAssign{Layer Separation}
        LayerAssign -->|Beacons| L1[BEACONS & BEACON_LABELS]
        LayerAssign -->|Boundaries| L2[SURVEY_BOUNDARY]
        LayerAssign -->|Bearings/Distances| L3[BEARINGS_DISTANCES]
        LayerAssign -->|Grid Lines| L4[GRID_NET]
        LayerAssign -->|Setbacks| L5[SETBACKS_BUFFERS]
        EntitiesSec --> EOF[End of File EOF]
        EOF --> DownloadDXF[Download .dxf for AutoCAD / Civil 3D / QGIS]
    end

    subgraph Import Workflow
        UploadDXF[Upload .dxf file] --> DXFParse[parseDXFFile]
        DXFParse --> ExtractEntities[Extract POINT, LINE, TEXT coordinates]
        ExtractEntities --> SyncCad[Instantiate CadBeacons, CadLines, CadAnnotations]
        SyncCad --> LoadCanvas[Load Directly into CadCanvas]
    end
```

---

## 5. How Each File in the Codebase Operates

### 5.1 Root & Configuration Files
- **`package.json`**: Defines application metadata, runtime dependencies (`leaflet`, `proj4`, `lucide-react`, `motion`, `html-to-image`), dev tools (`vitest`, `tsx`, `typescript`, `@tailwindcss/vite`), and build scripts (`dev`, `build`, `test`, `lint`).
- **`vite.config.ts`**: Configures the high-performance Vite bundler with Tailwind CSS plugin and React plugins.
- **`metadata.json`**: Platform manifest declaring application capabilities, security permissions, and app identity.
- **`.env.example`**: Documents optional external secrets and environment configurations.
- **`index.html`**: Entry point HTML shell loading fonts, responsive viewport tags, and React root element.

### 5.2 Core Types
- **`src/types.ts`**: Defines core GIS types (`MapDataset`, `MapPoint`, `MapLine`, `DatasetMetadata`, `GhanaGridConversionResult`, `ResearchMetadata`).
- **`src/types/cadSurveyTypes.ts`**: Comprehensive types for CAD surveying:
  - `CadBeacon`: Easting/Northing in survey feet, elevation, beacon type (concrete pillar, iron pin, wooden peg, traverse station), layer, fixity.
  - `CadLine`: Start/End coordinates, distance, bearing, line type (boundary, tie line, centerline, setback, construction).
  - `CadParcel`: Parcel ID, client name, beacon array, calculated area (sq ft, acres, hectares, perches), color edge.
  - `CadLayer`: Layer visibility, locking, color, opacity.
  - `CogoTraverseStation` & `TraverseMisclosureResult`: Bowditch adjustment stations, perimeter, linear/angular misclosure, precision ratio.
  - `CadProject`: Complete CAD project state encapsulating all entities.

### 5.3 Utility & Computational Math Modules
- **`src/utils/ghanaGrid.ts`**:
  - Registers the official EPSG:2136 War Office Transverse Mercator projection definition with `proj4`.
  - Provides `ghanaGridToWGS84()` and `wgs84ToGhanaGrid()` using the exact Gold Coast Survey Foot ratio ($1\text{ ft} = 0.3047997101815088\text{ m}$).
  - Automatically identifies whether numeric inputs represent latitude/longitude or high-magnitude Ghana Grid foot/meter values via `detectCoordinateType()`.
  - Embeds formal research metadata and DOI reference.
- **`src/utils/cadastralPlan.ts`**:
  - `calculateBearingAndDistance()`: Calculates Whole Circle Bearing (WCB) in Degrees, Minutes, Seconds ($\text{D}^\circ\text{ M}'\text{ S}''$) and Euclidean distance in survey feet.
  - `calculateParcelArea()`: Implements the Shoelace polygon algorithm on Eastings and Northings to produce precise square footage, acreage, hectares, and square meters.
  - `computeAutoGridIntersection()` & `computeGridBoundsForPaperAndScale()`: Calculates optimal starting/ending Eastings and Northings and grid line dimensions across all paper sheet sizes (A4–A0).
  - `getGridIntervalForScale()`: Maps scale ratios (1:1,250 $\rightarrow$ 2,000 ft, 1:2,500 $\rightarrow$ 1,000 ft, 1:5,000 $\rightarrow$ 500 ft, 1:10,000 $\rightarrow$ 250 ft, 1:25,000 $\rightarrow$ 100 ft) to appropriate interval geometry.
  - `generateBoundarySchedule()`: Assembles boundary traverse schedule rows for statutory site plans.
  - `GHANA_REGIONS`: Official dictionary of all 16 Ghanaian regions with regional surveyor codes and capitals.
- **`src/utils/cogoTraverse.ts`**:
  - `calculateTraverseRadiation()`: Computes forward target coordinates given base point, bearing (DMS), and horizontal distance.
  - `calculateBowditchAdjustment()`: Computes closed traverse misclosures ($dE, dN$), linear error, precision ratio (e.g. $1:15,000$), and applies compass rule corrections to all stations.
  - `calculateInverseWithBackBearing()`: Computes forward bearing, back bearing ($+180^\circ$), coordinate deltas, and distance.
  - `getAreaMultiUnits()`: Deconstructs area into Acres, Hectares, Perches/Poles, Square Feet, and Square Meters.
  - `calculateBoundarySetbackPolygon()`: Generates internal or external boundary buffer lines (e.g., 50 ft road reservations).
  - `calculateParcelSubdivision()`: Proportionally splits a cadastral parcel into $N$ equal lots.
- **`src/utils/cadEditingTools.ts`**:
  - Geometry algorithms for translating, duplicating, rotating around base points, calculating ray/segment line intersections, trimming lines, extending segments, parallel buffering/offsets, bisecting/splitting lines with intermediate beacons, and joining lines.
- **`src/utils/cadSnapEngine.ts`**:
  - Object Snap (OSNAP) detection engine identifying closest endpoints, midpoints, intersections, polar tracking rays ($15^\circ, 30^\circ, 45^\circ, 60^\circ, 90^\circ$), and Ghana Grid snaps within customizable pixel tolerances.
- **`src/utils/dxfCad.ts`**:
  - `exportProjectToDXF()`: Formats active CAD projects into industry-compliant AutoCAD R12 ASCII DXF files with layer definitions.
  - `parseDXFFile()`: Reads uploaded `.dxf` files, extracting `POINT`, `LINE`, and `TEXT` entities back into interactive survey elements.
- **`src/utils/elevationProfile.ts`**:
  - `generateElevationProfile()`: Generates cross-sectional elevation stations along any line, computing chainage ($0+00, 1+50$), slope percentages, and elevation extrema.
- **`src/utils/parsers.ts`**:
  - `parsePythonCode()`: Parses Python matplotlib/folium code to extract coordinates, titles, and figure labels.
  - `parseCSV()` & `inspectRawCsvRows()`: Parses CSV tables formatted as `northing, easting, beacon`, auto-mapping control stations and boundary corners.
  - `parseKML()` & `parseGeoJSON()`: Reads Google Earth KML placemarks and standard GeoJSON FeatureCollections.
- **`src/utils/exportMap.ts`**:
  - Handles vector and raster exports (GeoJSON, KML, CSV, TypeScript dataset code, and BibTeX citations).

### 5.4 CAD Studio Components (`src/components/cad/`)
- **`CadastralStudioWorkspace.tsx`**: The master container for CAD mode. Manages active tool selection, snap settings, zoom levels, crosshair cursor coordinates, and coordinates state synchronization between the canvas, left panel, right schedule, and bottom terminal.
- **`CadTopMenu.tsx`**: Top CAD navigation bar featuring pull-down menus (File, Draw, Modify, COGO, Tools, Help).
- **`CadCanvas.tsx`**: High-performance SVG drafting stage. Supports infinite pan, smooth mouse wheel zooming, dynamic grid generation with intersecting tick marks and coordinate labels, vertex/OSNAP snapping, rubber-band polyline drafting, distance measuring previews, beacon dragging, parcel rendering, and right-click context menu.
- **`CadLeftPanel.tsx`**: Context-sensitive sidebar. Offers quick tool buttons and dedicated parameter forms for Radiation (Bearing DMS + Distance), Bowditch Adjustment, Road Setbacks, Lot Subdivisions, and Transformation Tools.
- **`CadRightSchedule.tsx`**: Live inspector showing parcel metadata, total perimeter, multi-unit area breakdown (Acres, Hectares, Perches, Sq Ft), and auto-calculated boundary schedule table with Whole Circle Bearings and distances.
- **`CadTerminal.tsx`**: Resizable & undockable Surveyor CLI prompt. Supports typing rapid commands (`RAD 124-30-15 450 BP.2`, `INV BP.1 BP.2`, `BOWDITCH`, `SETBACK 50`, `SUBDIV 2`, `MOVE`, `ROTATE`, `TRIM`, `EXTEND`, `DXF`, `CLEAR`, `HELP`) with interactive feedback.

### 5.5 Statutory Cadastral Site Plan Components (`src/components/cadastral/`)
- **`CadastralPlanModal.tsx`**: Full-screen modal housing the A4–A0 Lands Commission Site Plan generator with print controls and export actions.
- **`CadastralMapCanvas.tsx`**: High-resolution SVG renderer for statutory site plans (neatlines, 4-grid line intersections, multi-grid networks for A3–A0, movable True North arrow, movable boundary schedule table, scale bar, locality/district title block, and editable footer marginalia).
- **`CadastralPlanForms.tsx`**: Tabbed parameter control drawer housing:
  - *Grid Setup Tab*: Direct starting & ending Eastings/Northings numeric inputs ($E_{\min}, E_{\max}, N_{\min}, N_{\max}$), scale selector ($1:1,250$ to $1:100,000$) with auto-adjusted grid interval calculation, Auto-Centralize button, incremental step shifters, cell count expanders, and plot extent diagnostic status badge.
  - *General & Marginalia Tabs*: Client names, plan titles, locality, district, regional surveyor offices, license numbers, survey dates, and tie lines.
- **`CadastralPlanHeader.tsx`**: Site plan top action bar with paper size selector (A4, A3, A2, A1, A0), orientation toggle (Portrait / Landscape), scale shortcut, and print/export actions.
- **`CadastralInquiryModal.tsx`**: On-canvas spatial measurement, area calculation, coordinate generation, and volume computation tool.
- **`CadastralCsvImportModal.tsx`**: Interactive wizard for mapping CSV columns (`Northing, Easting, Beacon`) into boundary corners and tie line control stations.

### 5.6 Web GIS Components
- **`Header.tsx`**: Clean, space-efficient header housing the Mode Switcher (**Web GIS** vs **Cadastral Studio**), active dataset indicator, quick action buttons, and research metadata badge.
- **`InteractiveMap.tsx`**: Leaflet GIS map canvas rendering OSM/Satellite basemaps, dataset markers, lines, polygons, and popups.
- **`TopNavigationMenu.tsx`**: Top navigation dropdowns for Data, Drawing, Overlays & HUD, Map Style, and Exports.
- **`FloatingDrawingToolbar.tsx`**: Floating canvas drawing palette (Point, Line, Polygon, Cadastral Box, Freehand, Undo/Redo).
- **`DualGridOverlay.tsx`**: Synchronized overlay lines for both WGS84 (Lat/Lon) and Ghana National Grid (EPSG:2136) with non-overlapping edge badges.
- **`UserGuideModal.tsx`**: Floating interactive user onboarding guide detailing all v3.0.0 capabilities.

---

## 6. How to Run the Application Locally

### Prerequisites
- **Node.js**: Version 18.0.0 or higher (Node 20+ recommended)
- **NPM**: Version 9.0.0 or higher

### Step-by-Step Instructions

1. **Clone or Download the Repository:**
   ```bash
   git clone https://github.com/life2allsofts/MapForge.git
   cd MapForge
   ```

2. **Install Dependencies:**
   ```bash
   npm install
   ```

3. **Launch the Development Server:**
   ```bash
   npm run dev
   ```
   The local Vite server will start on `http://localhost:3000` (or `http://0.0.0.0:3000`).

4. **Run the Automated Test Suite:**
   ```bash
   npm test
   ```
   *Alternatively, run in watch mode:*
   ```bash
   npx vitest
   ```

5. **Type Check & Lint:**
   ```bash
   npm run lint
   ```

---

## 7. Production Build & Deployment Guide

### 7.1 Production Build
To generate an optimized, static production bundle:
```bash
npm run build
```
This runs `vite build`, generating static HTML, JavaScript, and CSS assets inside the `dist/` directory.

### 7.2 Preview Production Build Locally
```bash
npm run preview
```
Serves the contents of `dist/` locally for validation prior to deployment.

### 7.3 Deployment Options

#### Option A: Containerized Cloud Run / Docker Deployment
MapForge is fully container-ready. Use the following standard `Dockerfile`:
```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 3000
COPY nginx.conf /etc/nginx/conf.d/default.conf
CMD ["nginx", "-g", "daemon off;"]
```

#### Option B: Vercel / Netlify / Cloudflare Pages (Static SPA)
- **Framework Preset**: Vite / React
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **SPA Rewrite Rule**: Redirect all routes (`/*`) to `/index.html`.

---

## 8. Evolutionary Project History (v1.0.0 to v3.2.9)

| Version | Release Focus | Key Capabilities Introduced |
| :--- | :--- | :--- |
| **v1.0.0** | *Code-to-Map Core* | - Matplotlib / Folium Python snippet parser (`clusters = [...]`).<br/>- Basic Leaflet map visualization with coordinate markers.<br/>- Initial EPSG:2136 War Office Transverse Mercator conversions. |
| **v2.0.0** | *Web GIS & Spatial Overlays* | - Dual Grid Overlay (WGS84 Lat/Lon + Ghana Grid survey feet).<br/>- Floating drawing suite (Point, Line, Polygon, Cadastral Box, Freehand).<br/>- Top Navigation Menu bar and slide-out data drawers.<br/>- Multi-format exports (GeoJSON, KML, CSV, TS code, BibTeX). |
| **v2.1.0 – v2.1.1** | *Cadastral Site Plan Studio* | - Lands Commission (Survey & Mapping Division) A4/A3 standard site plans.<br/>- Movable True North arrow and movable boundary schedule table.<br/>- 4-grid line intersection neatlines (1,000 ft / 500 ft multiples).<br/>- Dynamic footer column resizing and universal text editing. |
| **v3.0.0** | *CAD & COGO Foundation* | - Dual Mode Switcher (Web GIS & Cadastral CAD Studio).<br/>- Vector CAD drafting canvas with grid & vertex snaps.<br/>- Surveyor COGO calculations (radiation, inverse, Bowditch adjustment, setbacks, subdivision).<br/>- AutoCAD R12 DXF export/import & elevation profiles. |
| **v3.1.0 – v3.1.3** | *Advanced CAD Editing & OSNAP Suite* | - **Advanced CAD Editing Engine**: Move, Copy, Rotate around base points, Trim lines at intersecting boundaries, Extend lines to targets, Offset / Setbacks, Split lines with intermediate beacons, and Join connected segments.<br/>- **Multi-Mode Snap Engine (OSNAP)**: Visual indicators for Endpoints (🟩), Midpoints (🔺), Intersections (❌), Polar Angle Tracking (🔶) at $15^\circ/30^\circ/45^\circ/90^\circ$, and Ghana Grid snaps.<br/>- **Interactive Right-Click Context Menu**: Instant contextual menu for beacons, lines, parcels, and canvas with properties inspection, radiation, inverse, and geometric transforms.<br/>- **Movable & Resizable CAD Terminal**: Height dragging handle, floating undock window, command history traversal, and command pipeline. |
| **v3.1.4** | *Scale Intervals & Grid Coordinate Control* | - **Cadastral Scale Selector**: 1:1,250 to 1:100,000 with automatic grid interval recalculation ($1:1,250 \rightarrow 2,000\text{ ft}$, $1:2,500 \rightarrow 1,000\text{ ft}$, $1:5,000 \rightarrow 500\text{ ft}$, $1:10,000 \rightarrow 250\text{ ft}$, $1:25,000 \rightarrow 100\text{ ft}$).<br/>- **Starting & Ending Easting/Northing Controls**: Direct numeric inputs ($E_{\min}, E_{\max}, N_{\min}, N_{\max}$) for custom grid bounding and tightly wrapping plot boundaries.<br/>- **Paper Formats (A4–A0) Auto-Centralization**: Single-click auto-centering across sheet formats.<br/>- **Plot Extent & Centroid Diagnostic**: Live validation badge confirming parcel centralization. |
| **v3.1.5** | *Canvas Zoom, Mobile Experience & Movable Grid Annotations* | - **Canvas Mouse Scroll Zoom & Mobile Auto-Fit**: Mouse wheel zooming inside the cadastral plan generator canvas with responsive auto-fit scaling on mobile guaranteeing zero plan clipping upon launch.<br/>- **Mobile Long-Tap Label Editing**: 450ms long-press with haptic vibration feedback for editing beacon names and dragging pillar positions away from dense geometry.<br/>- **Movable Grid Coordinate Text & Line Extension**: Freehand dragging of Easting/Northing grid numbers with automatic grid line extension to meet moved labels.<br/>- **3-Step Centroid & Grid Centralization**: Extent-centroid-grid mapping algorithm.<br/>- **Default OpenStreetMap Basemap**: Defaulting to OSM and protecting against Esri World Imagery maxZoom/resolution limits. |
| **v3.1.6** | *Coordinate Extraction, Live Area Suite & Precision Formatting* | - **Building Corner Coordinate Extraction Tool (`coord_extract`)**: Crosshair map probing for Ghana National Grid (EPSG:2136) Easting/Northing in feet & meters alongside WGS84 Lat/Lon with 1-click clipboard copying and direct `+ Add to Dataset` point generator.<br/>- **Live Precision Area Measurement Suite (`measure_area`)**: Interactive polygon drafting with live floating HUD metrics (Acres to 4 decimals, Sq Ft, Sq Meters, Hectares, Perches, Perimeter ft/m) with Undo/Redo (`Ctrl+Z`/`Ctrl+Y`) and Save Polygon actions.<br/>- **Plan Data Table Custom Distance Precision & Bearing Formatting**: Surveyor controls for 0 to 4 distance decimal places and DMS (`057° 36' 15"`) vs DM (`057° 36.3'`) Whole Circle Bearing formatting.<br/>- **Streamlined Compact Header Layout**: Modernized icon-badged navigation with zero wrapping. |
| **v3.1.7** | *UI/UX Layering & Mobile Header Redesign* | - **Z-Index & Stacking Layer Hierarchy Fix**: Enforced strict `z-50` for top header and `z-30` for navigation bar so enquiry dropdown menu items always overlay unobstructed.<br/>- **Mobile-First Header Refactoring**: Removed redundant header controls, ensuring top-right settings/specs drawer is 100% accessible on all mobile devices without horizontal overflow.<br/>- **Consolidated Drawer Tool Hubs**: Integrated the complete Spatial Inquiry & COGO Measurement Suite into `LeftMenuDrawer` and platform features into `RightMenuDrawer`.<br/>- **Responsive Top Menu Bar**: Implemented horizontal scrolling for secondary nav on mobile. |
| **v3.1.8** | *Ghana Town Geocoding Search & Canvas Transition Hardening* | - **Ghana Town & Locality Geocoding Search (`MapSearchBar`)**: Integrated Nominatim geocoding restricted to Ghana (`countrycodes: 'gh'`) with debouncing, bounding-box framing, and pre-indexed Ghana hubs (Tema, Mankessim, Dawhenya, Dodowa, Accra, Kumasi, etc.).<br/>- **Animated Map Marker & Coordinate HUD**: High-visibility drop pin with live Ghana Grid (EPSG:2136) Easting/Northing in feet and auto-dismissal.<br/>- **Recent Search Caching & Geolocation**: Instant access to previous searches and GPS location pin.<br/>- **Cadastral Canvas Transition Fix**: Resolved `TypeError` crash when saving extracted corners to Cadastral Canvas with guaranteed `metadata` and `perimeterFt` schema safety.<br/>- **Global Application Error Boundary**: Graceful runtime exception recovery via `ErrorBoundary.tsx`. |
| **v3.1.9 – v3.2.2** | *Lands Commission Statutory Road Reservation & Right-of-Way Suite* | - **Road Reservation & Right-of-Way Engine**: Define roadways along any parcel boundary with custom per-side widths, continuous corner extensions, flush terminations, Lands Commission transparent fill standard, and live Net Deeded Area recalculations.<br/>- **AutoCAD DXF `ROADS` Layer**: Export road corridors, parallel offset limit lines, dashed centerlines, and upright text labels to dedicated AutoCAD layers.<br/>- **Real-Time Auto-Save (`autoSaveManager.ts`)**: Automatic workspace persistence to `localStorage` preserving all geometries, roads, and cadastral settings across refreshes. |
| **v3.2.3 – v3.2.5** | *Clean Zoom-to-Fit & Spatial Inspection Terminal* | - **Clean CAD Zoom-to-Fit Protection**: Distant geodetic control stations (SGS pillars) excluded by default during DXF/DWG export, ensuring `Zoom Extents` tightly frames the parcel without blank miles.<br/>- **Full-Sheet Spatial Measurement & Inspection Suite**: Measure distances, areas, and volumes across any sheet element or layout component with crosshair snapping.<br/>- **Plan Data Table Separation**: Widened 6-column boundary schedule with crystal-clear header separation. |
| **v3.2.6** | *Standard Windows Close Button & Non-Overlapping DWG/DXF Footer* | - **Standard Windows Application Window Title Bar & Dedicated Top-Right Close Button**: Pinned Windows-standard close button (`hover:bg-red-600 hover:text-white`) located strictly at the top-right corner of the Cadastral Plan Generator dialog, distinct from the tool icons, with native `Escape` key close handling.<br/>- **Statutory 3-Column Footer Non-Overlapping DWG & DXF Placement**: Formatted Column 1 Licensed Surveyor certification text into exact 5 bounded lines, with bottom-left `Date.[date]` and bottom-right signature dotted line above `LICENSED SURVEYOR NO; [licenseNo]`. Formatted Column 3 Approved Section with dotted signature line, `Regional Surveyor, GAR`, and `For Director of Surveys` in Title Case.<br/>- **Native AutoCAD Binary DWG Alignment Point Fix (`alignmentPoint`)**: Resolved bug in binary DWG exports (`@node-projects/acad-ts`) where `alignmentPoint` was unassigned for centered and right-aligned entities.<br/>- **Statutory 1,000 ft Cadastral Grid Interval Standardization & Paper Multi-Cell Auto-Framing**: Standardized Ghanaian Lands Commission 1,000 ft default grid interval with symmetric multi-cell framing tailored to paper formats (A4 = 1×1 cell, A3 = 2×2 cells, A2 = 3×3 cells, A1 = 5×5 cells, A0 = 7×7 cells). |
| **v3.2.7** | *Diagram of Survey (Not to Scale) & Statutory Approval Column Layout* | - **Diagram of Survey (Not to Scale)**: Full statutory Ghanaian Cadastral Diagram of Survey generation directly from CSV imports and interactive Polygon Area tool on map canvas.<br/>- **Control Radiation Rays & Closure Double Arrows**: Radiation rays radiate from Control Station (Base / Radiation Origin) to every plot corner beacon labeled with true azimuth bearings and ground distances in feet. Ray from control station to closure check station rendered with official double arrows (`<<` / `>>`), bearing, and distance.<br/>- **True Angular Direction Approximation**: Stations and radiation vectors positioned according to approximate geographic orientation relative to the plot and closure station.<br/>- **Interactive Selection or Coordinate Imputation**: Impute or override Control Station and Closure Check Station coordinates (Northing & Easting in feet) or select from imported point lists.<br/>- **3 Layout Viewing Modes**: Toggle between **Site Plan Only**, **Diagram of Survey (Not to Scale)**, and **Side-by-Side (Plan + Diagram)**.<br/>- **AutoCAD DXF & Native DWG Interoperability**: Includes dedicated `DIAGRAM_OF_SURVEY` CAD layer with radiation lines, closure double arrows, neatline, and station callout texts.<br/>- **Statutory Approval & Licensed Surveyor Alignment**: Approved Section precision hierarchy (`Regional Surveyor, GAR` with GAR beside title, and `For Director of Surveys` in Title Case) with dynamic column bounding preventing text overlap. |
| **v3.2.8** | *Selective CAD Layer Export & Non-Colliding Layout Margins* | - **Selective AutoCAD DXF & Native DWG Layer Export**: Multi-layer selection popup allows selective export of Layout Border, Plan Data Table, North Arrow, Beacons, Diagram of Survey, and Control Points.<br/>- **Clean Zoom-to-Fit Protection**: Distant control stations (SGS pillars) excluded by default so AutoCAD Zoom-to-Fit immediately frames the parcel.<br/>- **Surveyor Column 1 Multi-Line Word-Wrapping**: Text wrapping prevents horizontal overrun into Column 2 and Column 3. |
| **v3.2.9** | *Regional Number Batch Standardization, Movable Stations & Boundary Inset Edging* | - **Regional Number Batch Standardization (Details Tab)**: Dedicated interface to update regional number prefix (e.g. `SGGA B1258/26` in `SGGA B1258/26/1`) across all corner beacons in a single click with presets (`SGGA B1258/26`, `SGGA.C3335/26`, `SGGA G4250/24`, `SGA 105/26`) and `Apply to All` action.<br/>- **Corner Beacon Labels Editor**: Direct customization of individual corner beacon names imported from CSV or drafted with Polygon Area Tool.<br/>- **Interactive & Movable Diagram of Survey Elements**: Independently movable Control Point base; all radiation rays move dynamically with the station base while the parcel remains stationary, eliminating ray obstruction of the closure line. Draggable parcel polygon, closure station, and station/corner labels with 1-click Reset.<br/>- **Statutory Outward Site Plan Corner Label Alignment**: Automatic alignment outward from parcel centroid with default offset distance equal to text height (`10px`), ensuring corner labels never enter the plot boundary.<br/>- **Boundary Line Styles & Statutory Inset Edging Ribbon**: Normal, Peg & Dot (`[7.5, 2.5, 1.8, 2.5]`), and Dashed boundary line styles in black (`#000000`). Statutory edge rendered via parallel inward offset polygon into the plot in red (`#ef4444`), creating the authentic statutory pink/red edged ribbon boundary with adjustable offset distance.<br/>- **Automated Vitest Test Suite (59 Passing Tests)**: Verified regional number parsing, inward polygon offset math, and movable diagram geometry. |
| **v3.3.0 – v3.3.1** | *Site Plan Generator Primary Architecture & Multi-Source Importer* | - **Statutory Lands Commission Site Plan Generator as Primary Application**: Re-architectured application entry to default directly into the Statutory Site Plan Generator with multi-source coordinate importer (`Northings, Eastings, Label`).<br/>- **Interactive Startup User Guide**: Persistent preference (`localStorage`) greeting every user with comprehensive workflow instructions.<br/>- **Stand-alone Packaging**: Packaged standalone AutoLISP / ITACAD survey deliverables bundled with MapForge ZIP exports. |
| **v3.3.2** *(Current)* | *Adjustable 4-Corner Pull Plan Data Table & Auto-Scaling Typography* | - **Interactive 4-Corner Pull Resizing**: Dedicated interactive corner handles on all 4 corners (top-right, top-left, bottom-right, and bottom-left) with intuitive directional cursor feedback.<br/>- **Proportional Text Height & Figures Auto-Adjustment**: Text height scales smoothly between 3.2px and 14px as table width is reduced or pulled, automatically adjusting coordinate figures, bearings, distances, beacon names, and custom columns with zero line-wrapping anomalies.<br/>- **Two-Grid Ghanaian Interval Fit (1,000 ft)**: Optimized to compact cleanly into two 1,000 ft grid cells (~200px – 330px width) on any sheet size.<br/>- **Live Scale HUD Badge**: Real-time dimension and scaling HUD indicator displaying Width, Scale %, Text Height, and 2-Grid fit status.<br/>- **1-Click 2-Grid Snap Preset**: Toolbar action for instant snapping to Ghanaian 1,000 ft grid spacing. |

---

## 9. Future Development Roadmap

1. **3D Point Cloud & LiDAR Mesh Support**:
   - WebGL / Three.js integration for rendering drone photogrammetry LAS/LAZ point clouds and generating Digital Terrain Models (DTM) and Triangulated Irregular Networks (TIN).
2. **Real-time GNSS / RTK Bluetooth & Web Serial Ingestion**:
   - Connect directly to handheld RTK GNSS receivers (Emlid Reach, Trimble, Leica) via Web Bluetooth / Web Serial API for live rover beacon logging and stakeout navigation.
3. **Automated Multi-Lot Estate Planning Layouts**:
   - Algorithmic layout generation for residential estate subdivisions given road network constraints, cul-de-sacs, and statutory drainage reservations.
4. **Direct GELIS (Ghana Enterprise Land Information System) API Integration**:
   - Integration with Lands Commission online portal for automatic parcel verification, barcode generation, and digital submission of site plans.

---

## 10. Challenges Encountered & Mitigation Strategies

### 10.1 Geodetic Foot vs. International Foot Discrepancy
- **Challenge**: Ghana Grid (EPSG:2136) uses the British War Office Transverse Mercator projection based on the Gold Coast datum with Gold Coast Survey Feet ($1\text{ ft} = 0.3047997101815088\text{ m}$). Using the standard International Foot ($0.3048\text{ m}$) causes a systemic drift of over 3 meters across typical survey extents.
- **Mitigation**: Embedded the exact high-precision conversion constant into `ghanaGrid.ts` and registered the formal `+towgs84` 7-parameter transformation datum shift with `proj4`. Validated via unit tests with sub-millimeter precision.

### 10.2 Angular Notation & Whole Circle Bearing Math
- **Challenge**: Surveying bearings are measured clockwise from North ($0^\circ$), whereas standard Cartesian mathematics measures counter-clockwise from the X-axis ($0^\circ$ East). Additionally, surveyors input bearings in various notation formats (`124° 30' 15"`, `124-30-15`, `124.3015`).
- **Mitigation**: Implemented `calculateBearingAndDistance()` using `atan2(dE, dN)` and built a flexible regex parser `parseDMSInput()` in `cogoTraverse.ts` that handles all common field formats cleanly.

### 10.3 Vector Canvas Pan/Zoom Performance & Z-Index Layering
- **Challenge**: Large datasets with dozens of beacons, boundary lines, grid lines, and labels caused lag and mouse-event clipping when pan/zoom transforms were applied to mixed HTML/SVG elements.
- **Mitigation**: Consolidated all CAD graphics into a single unified SVG matrix transform layer in `CadCanvas.tsx`. Implemented screen-to-world coordinate inversions to guarantee that mouse interactions (vertex snaps, beacon drags, measurement clicks) operate seamlessly at any zoom level ($0.2\times$ to $10\times$).

### 10.4 AutoCAD Binary DWG Text Alignment Point Requirements
- **Challenge**: In AutoCAD DWG exports via `@node-projects/acad-ts`, setting `horizontalAlignment = TextHorizontalAlignment.Right` or `Center` while omitting `alignmentPoint` caused AutoCAD to default to Left-alignment from the insertion point. For statutory 3-column site plan footers, this caused the surveyor signature line and license number to bleed across Column 2 and Column 3.
- **Mitigation**: Configured explicit `alignmentPoint = new XYZ(x, y, 0)` on all text entities and introduced intelligent word-wrapping in `cadastralDxf.ts` that computes max character thresholds per line relative to Column 1 width ($fCol1Right - footerLeft$), strictly containing certification text within Column 1.

---

## 11. Testing & Quality Assurance Suite

MapForge incorporates a comprehensive automated unit and regression test suite powered by **Vitest**.

### Test Suite Summary

| Test File | Test Suite Focus | Test Cases |
| :--- | :--- | :--- |
| `tests/ghanaGrid.test.ts` | EPSG:2136 transformations, Gold Coast Foot ratio, WGS84 round-trip, coordinate type detection | 4 |
| `tests/cadastralPlan.test.ts` | Bearing & distance, Shoelace area, 4-grid intersection box, statutory 1,000 ft grid intervals, paper bounds, Ghanaian regions, custom precision & DMS/DM formats, regional number parsing & batch formatting, statutory inward offset polygon bisector math, and movable Diagram of Survey elements | 10 |
| `tests/roadReservation.test.ts` | Vector road offsets, perpendicular normals, parallel limit lines, centroid positioning, deeded area deductions, inner vs outer reservations | 10 |
| `tests/geoSearch.test.ts` | Town & locality geocoding, bounding-box framing, Ghana boundary filtering, coordinate pin drop | 3 |
| `tests/topMenuBarDropdown.test.tsx` | Top navigation dropdown interaction, floating toolbar states, item reordering | 2 |
| `tests/cogoTraverse.test.ts` | Forward radiation, inverse calculations, Bowditch compass rule adjustment, multi-unit area, setback buffers, parcel subdivision | 7 |
| `tests/cadEditingTools.test.ts` | Line-line intersections, element movement, copy/duplication, rotation, parallel offsets, line splits, line joins, trims, extends | 9 |
| `tests/cadSnapEngine.test.ts` | Object Snaps (endpoint, midpoint, intersection), Polar tracking angles, Ghana Grid interval snapping | 5 |
| `tests/dxfCad.test.ts` | AutoCAD R12 ASCII DXF export structure, non-overlapping statutory footer columns, DWG alignment points, ROADS layer, and DXF entity parser | 3 |
| `tests/sitePlanGeneratorV330.test.tsx` | v3.3.0 Site Plan Generator launcher, Northings/Eastings/Label CSV & manual format, Header mode navigation, Area Polygon integration, startup guide preference | 9 |
| `tests/cadastralPlanDataTableV332.test.tsx` | v3.3.2 4-corner pull interactive resizing, top-right inward/outward auto-scaling, proportional text heights, 2-grid snap interval preset | 5 |
| `tests/elevationProfile.test.ts` | Elevation transects, chainage stationing ($0+00$), slope gradient percentages, elevation extrema | 1 |
| `tests/parsers.test.ts` | Python cluster parsing, CSV northing/easting/beacon inspector, GeoJSON FeatureCollections, KML placemarks | 5 |
| **Total** | **All Core Modules Covered** | **73 Tests Passing** |

### Executing the Tests
```bash
npm test
```
**Expected Output:**
```text
 ✓ tests/sitePlanGeneratorV330.test.tsx (9 tests)
 ✓ tests/cadastralPlanDataTableV332.test.tsx (5 tests)
 ✓ tests/topMenuBarDropdown.test.tsx (2 tests)
 ✓ tests/geoSearch.test.ts (3 tests)
 ✓ tests/dxfCad.test.ts (3 tests)
 ✓ tests/cogoTraverse.test.ts (7 tests)
 ✓ tests/parsers.test.ts (5 tests)
 ✓ tests/roadReservation.test.ts (10 tests)
 ✓ tests/cadEditingTools.test.ts (9 tests)
 ✓ tests/cadastralPlan.test.ts (10 tests)
 ✓ tests/ghanaGrid.test.ts (4 tests)
 ✓ tests/cadSnapEngine.test.ts (5 tests)
 ✓ tests/elevationProfile.test.ts (1 test)

 Test Files  13 passed (13)
      Tests  73 passed (73)
```

---

*Authored by **Isaac Tetteh-Apotey** — Geomatics Engineer & Software Developer (GhIS Member)*  
*Research Citation DOI: [10.5281/zenodo.18133088](https://zenodo.org/doi/10.5281/zenodo.18133088)*
