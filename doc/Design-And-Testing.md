# ITA-Cadastral-Studio

**From coordinate data or field capture to a cadastral plan.**

ITA-Cadastral-Studio is a web-based cadastral plan generation platform that brings coordinate processing, field data capture, interactive mapping and cadastral drafting into one workflow.

Bring coordinates from supported sources including Ghana Grid, WGS84 and CSV files or capture corners directly using a mobile phone at the site. The platform processes the coordinates, calculates bearings and distances, plots the corners on an interactive map and generates a site plan formatted with reference to the Ghana Technical Guidelines (2008).

The resulting plans and data can be reviewed by licensed surveyors, who determine whether the source data and generated output are suitable for their intended purpose.

## What you get

- **Cadastral plan:** Neatline, grid, north arrow, Plan Data Table containing Whole Circle Bearings and distances, corner beacon labels and surveyor marginal information.
- **PDF site plan:** A document that can support applications such as GWCL and ECG meter requests, subject to the receiving organisation's requirements.
- **DXF export:** A CAD drawing for further editing and printing in AutoCAD or compatible software.
- **Interactive map:** The same corners plotted against OpenStreetMap or satellite imagery for geographical context and visual inspection.

## How it works

### 1. Bring your coordinates

Use supported coordinate sources:

- Ghana Grid (EPSG:2136) Eastings and Northings in feet.
- Geographic coordinates (WGS84 latitude and longitude), including coordinates obtained from Google Earth.
- CSV import using Northing, Easting and Label fields.

### 2. Capture corners directly

**Map-based digitisation:** Click plot or building corners on the interactive map, close the shape and select Generate Cadastral Plan. The selected positions are converted to Ghana Grid and entered into the Plan Data Table.

**Mobile field capture:** Visit the site, use Current Location and capture the corners using your phone. The generated plan can display the observed positional accuracy limitations of phone-GNSS capture.

### 3. Generate the plan

The platform converts supported coordinates into Ghana Grid, calculates bearings and distances, and automatically constructs the cadastral drawing and Plan Data Table.

### 4. Export your work

Download the PDF or PNG site plan or export the drawing as DXF for further editing and printing in CAD Software.

## Professional responsibility

ITA-Cadastral-Studio automates data processing and plan generation. It does not independently certify boundary positions or guarantee that every output meets the accuracy requirements of every surveying purpose. The licensed surveyor remains responsible for assessing the source data and determining the suitability of the resulting plan.

**ITA-Cadastral-Studio — From coordinate data or field capture to a cadastral plan.**

---

# Technical Design, Architecture & Testing Guide (v3.3.7)

*Release Tag: `'from MapForge to ITA-Cadastral-Studio'`*  
**Live Demo:** **[https://ita-cadastral-studio.vercel.app](https://ita-cadastral-studio.vercel.app)**

---

## 1. Executive Summary

**ITA-Cadastral-Studio** is an advanced Web GIS and professional **Cadastral Plan & Surveying CAD Studio** engineered to bridge the desktop-mobile and GIS-CAD divide in geospatial surveying, land administration, and cartography.

ITA-Cadastral-Studio **v3.3.7** (`'from MapForge to ITA-Cadastral-Studio'`) establishes a unified workflow across its primary **Site Plan Generator** dashboard, **GIS Map**, and **Cadastral Studio** CAD workspace:

1. **Brand Transition & Unified Visual Identity (v3.3.7):** Replaced legacy branding across UI, package metadata, local persistence (`ita_cadastral_studio_*`), DXF/DWG exports, AutoLISP bundle (`public/ITACAD/`), and documentation with **ITA-Cadastral-Studio** and custom vector identity (`BrandLogo.tsx` and `/public/favicon.svg`).
2. **Direct Dashboard Startup & On-Demand User Guide (v3.3.7):** Removed the automatic User Guide popup on first load so users land immediately on the Cadastral Site Plan greeting workspace; the Interactive User Guide opens strictly when requested via the header **Guide** button, menu bar, or drawers.
3. **Ghana Technical Guidelines (2008) & Professional Responsibility Framing (v3.3.7):** Aligned all text and templates with neutral cadastral terminology referencing the **Ghana Technical Guidelines (2008)** and surfaced the licensed surveyor review notice across the greeting dashboard, User Guide, and CAD Export modal.
4. **500 ft Centralization Rounding & Truncated Index Grid Lines (v3.3.6):** When a parcel is not centered within four `1,000 ft` grid lines, centralization snaps grid bounds to fixed `500 ft` multiples (e.g. `901500–902500 E`, `218500–219500 N`), captures intermediate `1,000 ft` index grid lines (`902000 E`, `219000 N`) in `truncatedEastings`/`truncatedNorthings`, and clamps perimeter stubs with a `20 ft` buffer so truncated lines never cross the parcel (`Auto`, `Always`, `Off`).
5. **Switchable Grid Line Styles (`border_trimmed` vs `edge_ticks`, v3.3.6):** Toggle between **Full-to-Border Trimmed** (lines extend to header bottom, footer top, and inner sheet borders via `ResizeObserver` measurements and trim cleanly around `${e} E` / `${n} N` labels via `computeTrimmedSegments1D`) and classic **Edge Ticks** across canvas preview, Grid Setup, and AutoCAD exports.
6. **True North Arrow Reference Meridian Text (`Bearings referred to / Meridian 1° West / National Grid`, v3.3.6):** Standardized 3-line default caption with multi-line `<textarea>` editor and upper-left margin clearance above intermediate `N` grid lines.
7. **AutoCAD AC1015 Serialization, `_Layout` Normalization & 960 ft Wrapped Plan Table (v3.3.5–v3.3.6):** Restored all DXF `MTEXT` entities, fixed `AC1015` group `330` table handles, normalized `_Layout` bundler prefixes (`ensureAcadClassNamesNormalized`), enforced `960 ft` width (`20 ft` grid inset) with word-wrapping and configurable text height (default `10`), defaulted Ghana Grid net/labels checkboxes ON, placed `Control Point -> First Corner` on Row 1, added 8-way canvas resizing with `.no-print` PNG selection suppression, and scaled A4 layout dimensions (`2,253 × 1,534 ft`) dynamically across A3–A0 (`getLayoutDimensionsForGrid`).
8. **Plan Data Table Formatting, CORS Footnote & Diagram Notice (v3.3.3–v3.3.5):** Whole Circle Bearings default to `056°01'` (`dm`), distances to 1 decimal place, North Arrow centered in the `236 ft` margin (`118 ft`), editable `NB: COORDINATES ARE BASED ON NEW CORS` footnote above the footer, and `NOT DRAWN TO SCALE` on Diagram of Survey borders.
9. **Adjustable Corner-Pull Plan Data Table (v3.3.2):** Interactive handle resizing with proportional typography and word wrapping.
10. **Road Reservation & Right-of-Way System (v3.2.2):** Transparent road corridors along any parcel boundary with custom per-side widths, inner right-of-way deductions, outer road frontage, parallel offset vectors, dashed centerlines, live net area recalculation, and AutoCAD DXF `ROADS` layer export.
11. **Real-Time Auto-Save & Session Persistence (v3.2.1):** Continuous background state synchronization to `localStorage`.
12. **COGO, Traverse & Advanced CAD OSNAP Suite (v3.0.0–v3.1.9):** Forward traverse radiation, inverse bearings, Bowditch compass rule closure adjustment, boundary setbacks, parcel subdivision, CAD editing tools (`Move`, `Copy`, `Rotate`, `Trim`, `Extend`, `Offset`, `Split`, `Join`), Ghana town geocoding (`MapSearchBar`), coordinate extraction, live area measurement, and bidirectional DXF R12/AC1015 interoperability.
13. **Empirically Validated EPSG:2136 Engine:** Based on published research by **Isaac Tetteh-Apotey** (*"Bridging the Desktop-Mobile Divide: Regional Optimization of Ghana's National Grid for Mobile and Web Applications"*, **DOI: [10.5281/zenodo.18133088](https://zenodo.org/doi/10.5281/zenodo.18133088)**).

---

## 2. Table of Contents

- [1. Executive Summary](#1-executive-summary)
- [2. Table of Contents](#2-table-of-contents)
- [3. Detailed Project Structure & File Directory](#3-detailed-project-structure--file-directory)
- [4. System Architecture & Mermaid Diagrams](#4-system-architecture--mermaid-diagrams)
  - [4.1 High-Level Workspace Architecture](#41-high-level-workspace-architecture)
  - [4.2 Coordinate Transformation Pipeline (EPSG:2136 War Office TM)](#42-coordinate-transformation-pipeline-epsg2136-war-office-tm)
  - [4.3 COGO & Bowditch Compass Rule Adjustment Flow](#43-cogo--bowditch-compass-rule-adjustment-flow)
  - [4.4 DXF CAD Generation & Ingestion Lifecycle](#44-dxf-cad-generation--ingestion-lifecycle)
- [5. How Key Modules Operate](#5-how-key-modules-operate)
- [6. How to Run the Application Locally](#6-how-to-run-the-application-locally)
- [7. Production Build & Deployment Guide](#7-production-build--deployment-guide)
- [8. Evolutionary Project History (v1.0.0 to v3.3.7)](#8-evolutionary-project-history-v100-to-v337)
- [9. Future Development Roadmap](#9-future-development-roadmap)
- [10. Challenges Encountered & Mitigation Strategies](#10-challenges-encountered--mitigation-strategies)
- [11. Testing & Quality Assurance Suite](#11-testing--quality-assurance-suite)

---

## 3. Detailed Project Structure & File Directory

```text
ITA-Cadastral-Studio/
├── .env.example                          # Environment variable configuration template
├── index.html                            # Main HTML5 entry point and favicon reference
├── package.json                          # NPM dependencies, scripts, and version (v3.3.7)
├── tsconfig.json                         # TypeScript compiler configuration
├── tsconfig.node.json                    # Node-specific TypeScript compiler configuration
├── vite.config.ts                        # Vite bundler configuration with Tailwind CSS plugin
├── metadata.json                         # Platform app identity & permissions
├── README.md                             # Project overview, workflow guide & changelog
├── public/
│   ├── favicon.svg                       # Custom ITA-Cadastral-Studio vector icon
│   └── ITACAD/                           # Standalone AutoLISP companion suite (ITACAD.lsp, mf-*.lsp)
├── doc/
│   └── Design-And-Testing.md             # Technical design, architectural diagrams, & test guide
├── tests/                                # Automated Vitest test suite (17 files)
│   ├── ghanaGrid.test.ts                 # EPSG:2136 & WGS84 coordinate transformations
│   ├── cadastralPlan.test.ts             # Bearing, distance, area, 4-grid intersections
│   ├── cadastralPlanDataTableControls.test.tsx # 8-way resizing, wrapping, PNG filter & _Layout DXF
│   ├── cadastralPlanDataTableV332.test.tsx    # Corner-pull table scaling & 2-grid fit
│   ├── gridDefaultsAndControlRow.test.tsx     # CAD grid defaults & Control Point Row 1 schedule
│   ├── gridCentralizationAndNorthArrow.test.tsx # 500 ft rounding, truncated stubs, border_trimmed vs edge_ticks, Meridian 1° West
│   ├── sitePlanGeneratorV330.test.tsx         # Launcher, startup greeting dashboard & on-demand Guide
│   ├── sitePlanLayoutV333.test.tsx            # A4–A0 layout dimensions & text heights
│   ├── roadReservation.test.ts           # Road reservations, offsets, area deductions
│   ├── geoSearch.test.ts                 # Ghana town geocoding search & coordinate HUD
│   ├── topMenuBarDropdown.test.tsx       # Top navigation dropdowns and toolbar state
│   ├── cogoTraverse.test.ts              # Radiation, Bowditch adjustment, setbacks, subdivision
│   ├── cadEditingTools.test.ts           # Move, copy, rotate, trim, extend, offset, split, join
│   ├── cadSnapEngine.test.ts             # OSNAP endpoint, midpoint, intersection, polar, grid snaps
│   ├── dxfCad.test.ts                    # DXF R12 export & import parser validation
│   ├── elevationProfile.test.ts          # Chainage, slope gradient, & terrain cross-sections
│   └── parsers.test.ts                   # Python code, CSV, GeoJSON, and KML parsers
└── src/
    ├── main.tsx                          # React 19 application mounting point
    ├── App.tsx                           # Master root state container (Site Plan, GIS Map, CAD Studio)
    ├── index.css                         # Global styling, Tailwind CSS directives & @media print
    ├── types.ts                          # Global types for GIS datasets, points, lines, research
    ├── types/
    │   └── cadSurveyTypes.ts             # Specialized CAD, COGO, Beacon, Layer, & Traverse types
    └── utils/
        ├── ghanaGrid.ts                  # War Office Transverse Mercator EPSG:2136 math engine
        ├── cadastralPlan.ts              # 500 ft rounding, truncated stubs, A4–A0 scaling, WCB bearings
        ├── cadastralDxf.ts               # Site plan AC1015 DXF & native DWG generator (960 ft wrapped table)
        ├── autocadDxfSerializer.ts       # AC1015 group 330 owner handles & _Layout class normalizer
        ├── cogoTraverse.ts               # COGO radiation, Bowditch adjustment, setbacks, parcel slicing
        ├── cadEditingTools.ts            # Geometry transformation & topology algorithms
        ├── cadSnapEngine.ts              # Precision OSNAP & polar tracking engine
        ├── dxfCad.ts                     # AutoCAD R12 ASCII DXF generator and entity parser
        ├── elevationProfile.ts           # Chainage stationing and terrain slope transects
        ├── parsers.ts                    # Python matplotlib parser, CSV, KML, GeoJSON
        ├── itacadBundle.ts               # AutoLISP ITACAD ZIP bundler (downloadItaCadastralZip)
        ├── autoSaveManager.ts            # Persistent session recovery (ita_cadastral_studio_autosave_v1)
        └── exportMap.ts                  # SVG, PNG, GeoJSON, KML, CSV, and BibTeX exporters
    └── components/
        ├── BrandLogo.tsx                 # ITA-Cadastral-Studio vector brand mark
        ├── Header.tsx                    # Top bar with Mode Switcher (Site Plan / GIS / CAD)
        ├── InteractiveMap.tsx            # Leaflet map canvas with OSM/Satellite & drawing tools
        ├── TopMenuBar.tsx                # Categorized top dropdown bar
        ├── LeftMenuDrawer.tsx            # Data manager, CSV importer, & coordinate inquiry tools
        ├── RightMenuDrawer.tsx           # Specs, theme settings & tools directory
        ├── UserGuideModal.tsx            # On-demand interactive user guide & professional notice
        ├── ExportModal.tsx               # Multi-format exporter & ITACAD ZIP packager
        ├── cad/                          # Cadastral Studio CAD Workspace
        │   ├── CadastralStudioWorkspace.tsx
        │   ├── CadTopMenu.tsx
        │   ├── CadCanvas.tsx
        │   ├── CadLeftPanel.tsx
        │   ├── CadRightSchedule.tsx
        │   └── CadTerminal.tsx
        └── cadastral/                    # Cadastral Site Plan Generator Studio
            ├── CadastralPlanModal.tsx
            ├── CadastralMapCanvas.tsx
            ├── CadastralPlanDataTable.tsx
            ├── CadastralPlanForms.tsx
            ├── CadExportModal.tsx
            ├── CadastralPlanHeader.tsx
            ├── RoadReservationEditor.tsx
            ├── CadastralDiagramOfSurvey.tsx
            ├── CadastralPlanFooter.tsx
            ├── CadastralInquiryModal.tsx
            ├── CadastralCsvImportModal.tsx
            └── SitePlanEntryModal.tsx
```

---

## 4. System Architecture & Mermaid Diagrams

### 4.1 High-Level Workspace Architecture

```mermaid
graph TD
    User([User / Surveyor]) --> Header[Header & BrandLogo]
    Header --> ModeSwitch{Workspace Switcher}

    ModeSwitch -->|appMode === 'siteplan'| SP[Greeting Dashboard & Site Plan Generator]
    ModeSwitch -->|appMode === 'gis'| GIS[Web GIS Workspace]
    ModeSwitch -->|appMode === 'cad'| CAD[Cadastral Studio CAD Workspace]

    subgraph Web GIS Mode
        GIS --> LeafletMap[InteractiveMap - Leaflet Canvas]
        GIS --> TopNav[TopMenuBar]
        GIS --> LeftDrawer[LeftMenuDrawer - Data Importer]
        GIS --> RightDrawer[RightMenuDrawer - Specs & Settings]
        GIS --> DualGrid[DualGridOverlay - EPSG:2136 & WGS84]
    end

    subgraph Cadastral Site Plan Modal
        SP --> CadastralModal[CadastralPlanModal - A4 to A0 Print & CAD]
        GIS --> CadastralModal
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
        CadCanvas & CadastralModal --> CadPlanEngine[cadastralPlan.ts - Bearings, 500ft Grid & Paper Sizing]
        CadastralModal --> CadDxfEngine[cadastralDxf.ts - AC1015 DXF & DWG Export]
        CadCanvas --> DxfEngine[dxfCad.ts - DXF R12 Exporter/Parser]
        LeftDrawer & CadTop --> ParsersEngine[parsers.ts - Python / CSV / KML / GeoJSON]
    end
```

---

### 4.2 Coordinate Transformation Pipeline (EPSG:2136 War Office TM)

```mermaid
flowchart LR
    Input[Input Coordinates: CSV / Field GNSS / CAD] --> Detect{detectCoordinateType}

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

    Proj4TM --> DualOutput[Dual Coordinate Object: Lat/Lon + EastingFt/NorthingFt]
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

    Note over COGO: Linear Misclosure = sqrt(dE^2 + dN^2)<br/>Precision = TotalPerimeter / Misclosure<br/>Corr_i = - (Dist_cum / TotalDist) * Misclosure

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
        PlanState[CadastralPlanConfig & Beacons] --> DxfAC1015[buildCadastralPlanDxfBuilder]
        DxfAC1015 --> NormClass[ensureAcadClassNamesNormalized _Layout fix]
        NormClass --> LayersOut[SHEET_BORDER, GRID_LINES, GRID_LABELS, SURVEY_BOUNDARY, SCHEDULE_TABLE 960ft, CERTIFICATE_FOOTER, ROADS, DIAGRAM_OF_SURVEY]
        LayersOut --> DownloadCAD[Download .dxf or binary .dwg]
    end

    subgraph Import Workflow
        UploadDXF[Upload .dxf file] --> DXFParse[parseDXFFile]
        DXFParse --> ExtractEntities[Extract POINT, LINE, TEXT coordinates]
        ExtractEntities --> SyncCad[Instantiate CadBeacons, CadLines, CadAnnotations]
        SyncCad --> LoadCanvas[Load Directly into CadCanvas]
    end
```

---

## 5. How Key Modules Operate

- **`src/utils/ghanaGrid.ts`**: Registers EPSG:2136 War Office Transverse Mercator in `proj4` with Gold Coast Survey Foot constant `0.3047997101815088 m`, providing bidirectional WGS84 <-> Ghana Grid conversion and magnitude-based coordinate auto-detection.
- **`src/utils/cadastralPlan.ts`**: Computes Whole Circle Bearings, Shoelace parcel areas, 500 ft snapped centralization bounds (`computeGridBoundsForPaperAndScale`), truncated intermediate index stubs (`getGridLinesForPaperSize`), segment trimming around labels (`computeTrimmedSegments1D`), A4–A0 sheet dimension scaling (`getLayoutDimensionsForGrid`), inward edge ribbon offsets, road reservation geometry, and Diagram of Survey layouts.
- **`src/utils/cadastralDxf.ts` & `src/utils/autocadDxfSerializer.ts`**: Generates AutoCAD AC1015 ASCII DXF and binary DWG outputs with 960 ft word-wrapped schedule tables, 3-column certification footers, normalized `_Layout` subclass mappings, and valid group `330` owner handles.
- **`src/components/cadastral/`**: Houses the complete sheet preview (`CadastralMapCanvas`), 8-way resizable wrapping `Plan Data Table` (`CadastralPlanDataTable`), `Diagram of Survey`, `RoadReservationEditor`, and `CadExportModal`.

---

## 6. How to Run the Application Locally

```bash
git clone https://github.com/life2allsofts/ITA-Cadastral-Studio.git
cd ITA-Cadastral-Studio
npm install
npm run dev      # http://localhost:3000
npm test         # Vitest test suite
npm run lint     # TypeScript verification
```

---

## 7. Production Build & Deployment Guide

```bash
npm run build    # Builds static SPA into dist/
npm run preview  # Previews production build locally
```

---

## 8. Evolutionary Project History (v1.0.0 to v3.3.7)

| Version | Release Focus | Key Capabilities Introduced |
| :--- | :--- | :--- |
| **v1.0.0** | *Code-to-Map Core* | Python snippet parser (`clusters = [...]`), Leaflet visualization, initial EPSG:2136 conversions. |
| **v2.0.0 – v2.1.1** | *Web GIS & Cadastral Site Plan* | Dual Grid Overlay, floating drawing suite, multi-format exports, A4/A3 site plans with movable North Arrow and Plan Data Table. |
| **v3.0.0 – v3.1.9** | *CAD Studio, COGO, OSNAP & Spatial Search* | Dual workspace switcher, SVG vector CAD drafting, COGO radiation/inverse/Bowditch, CAD editing (`Move`/`Copy`/`Rotate`/`Trim`/`Extend`/`Offset`/`Split`/`Join`), OSNAP, Ghana town geocoding search (`MapSearchBar`), coordinate extraction, live area HUD, and `ErrorBoundary`. |
| **v3.2.0 – v3.2.9** | *DXF Interop, Roads, Diagram of Survey & Regional Pillars* | Road Reservation system (transparent corridors, continuous/flush extensions, net deeded area deductions, DXF `ROADS` layer), real-time auto-save, Diagram of Survey with movable control/closure stations & `<<`/`>>` tie ray, selective CAD layer export, regional pillar batch formatting, and inward pink/red boundary edging. |
| **v3.3.0 – v3.3.2** | *Site Plan Generator & Adjustable Table* | Multi-source coordinate entry (`Northings, Eastings, Label`), Area Polygon link, corner-pull table resizing with proportional text and `2-Grid` fit, and ITACAD AutoLISP bundle. |
| **v3.3.3 – v3.3.5** | *Layout Bounds, Text Heights & CORS Footnote* | `2,253 × 1,534 ft` A4 layout bounds, grid text height `20`, corner label height `10`, double-click text editor, WCB `056°01'` (`dm`) & 1-decimal defaults, `118 ft` North Arrow spacing, editable CORS footnote, and Diagram `NOT DRAWN TO SCALE` notice. |
| **v3.3.6** | *500 ft Truncated Grids, Border-Trimmed Style & AC1015 DXF Fixes* | Fixed 500 ft centralization rounding, clamped index stubs (`Auto`/`Always`/`Off`), `border_trimmed` vs `edge_ticks` grid styles, 3-line `Meridian 1° West` caption, `960 ft` wrapped DXF table, 8-way table resizing, `.no-print` PNG suppression, `_Layout` class normalization, default CAD grid checkboxes, Row 1 Control Point tie, and `A4`–`A0` automatic layout scaling. |
| **v3.3.7** *(Current)* | **`'from MapForge to ITA-Cadastral-Studio'`** | Full platform rebrand to **ITA-Cadastral-Studio** with new vector logo/favicon (`BrandLogo.tsx`, `favicon.svg`), immediate greeting dashboard launch with on-demand User Guide (via Guide button/menu), alignment with **Ghana Technical Guidelines (2008)** terminology, explicit Licensed Surveyor review notice across dashboard/guide/exports, and updated documentation & Vitest test suite. |

---

## 9. Future Development Roadmap

1. **3D Point Cloud & LiDAR Mesh Support**: WebGL / Three.js integration for drone photogrammetry point clouds and DTM/TIN generation.
2. **Real-time GNSS / RTK Bluetooth & Web Serial Ingestion**: Live rover beacon logging and stakeout navigation.
3. **Automated Multi-Lot Estate Planning Layouts**: Algorithmic subdivision layout generation with road networks and drainage reserves.
4. **Cadastral Verification Portal Interoperability**: Digital parcel verification and structured package submission workflows.

---

## 10. Challenges Encountered & Mitigation Strategies

- **Gold Coast Survey Foot vs. International Foot**: Embedded `0.3047997101815088 m` and `+towgs84 = -199, 32, 322` inside `ghanaGrid.ts` for sub-millimeter transformation consistency.
- **Whole Circle Bearing Angles**: Implemented `atan2(dE, dN)` clockwise azimuth math and multi-notation DMS parsing in `cogoTraverse.ts`.
- **AutoCAD AC1015 Subclass Normalization & Text Alignment**: Added explicit `alignmentPoint` coordinates, 960 ft word-wrapping in `cadastralDxf.ts`, and `ensureAcadClassNamesNormalized()` in `autocadDxfSerializer.ts` so bundled builds serialize valid `_Layout` and `MTEXT` records.

---

## 11. Testing & Quality Assurance Suite

ITA-Cadastral-Studio incorporates an automated **Vitest** regression suite across 17 test files covering geodetic transforms, cadastral geometry, road reservations, 500 ft grid centralization, border-trimmed lines, DXF/DWG serialization, COGO/OSNAP math, parsers, and UI startup/navigation flows:

| Test File | Test Suite Focus |
| :--- | :--- |
| `tests/ghanaGrid.test.ts` | EPSG:2136 transformations, Gold Coast Foot ratio, WGS84 round-trip |
| `tests/cadastralPlan.test.ts` | Bearings, Shoelace area, 4-grid box, 1,000 ft grid intervals, regional prefixes, inward offsets, Diagram of Survey |
| `tests/roadReservation.test.ts` | Vector road offsets, transparent fills, extensions, net deeded area deductions |
| `tests/geoSearch.test.ts` | Ghana town geocoding, boundary filtering, coordinate HUD |
| `tests/topMenuBarDropdown.test.tsx` | Top navigation dropdown interaction and toolbar state |
| `tests/cogoTraverse.test.ts` | Forward radiation, inverse bearings, Bowditch adjustment, setbacks, subdivision |
| `tests/cadEditingTools.test.ts` | Intersections, move, copy, rotate, offset, split, join, trim, extend |
| `tests/cadSnapEngine.test.ts` | OSNAP endpoint, midpoint, intersection, polar tracking, grid snaps |
| `tests/dxfCad.test.ts` | AutoCAD R12 & AC1015 DXF export, non-overlapping 3-column footer, DWG buffer |
| `tests/sitePlanGeneratorV330.test.tsx` | Entry modal tabs, `ita_cadastral_studio_*` startup keys, immediate greeting dashboard, on-demand User Guide |
| `tests/cadastralPlanDataTableV332.test.tsx` | Corner-pull interactive resizing, proportional typography, 2-grid fit |
| `tests/sitePlanLayoutV333.test.tsx` | A4 base layout bounds (`2,253 × 1,534 ft`), grid/corner text heights, double-click text modal |
| `tests/cadastralPlanDataTableControls.test.tsx` | 8-way resizing, fixed word-wrap, `.no-print` PNG filter & `_Layout` DXF normalization |
| `tests/gridDefaultsAndControlRow.test.tsx` | Default CAD Grid checkboxes & Row 1 Control Point -> First Corner schedule sync |
| `tests/gridCentralizationAndNorthArrow.test.tsx` | 500 ft centralization rounding, clamped truncated index stubs, `border_trimmed` vs `edge_ticks`, `Meridian 1° West` caption |
| `tests/elevationProfile.test.ts` | Elevation transects, chainage stationing, slope gradients |
| `tests/parsers.test.ts` | Python, CSV, GeoJSON, and KML parsers |

```bash
npm test
```

---

*Authored by **Isaac Tetteh-Apotey** — Geomatics Engineer & Software Developer (GhIS Member)*  
*Research Citation DOI: [10.5281/zenodo.18133088](https://zenodo.org/doi/10.5281/zenodo.18133088)*
