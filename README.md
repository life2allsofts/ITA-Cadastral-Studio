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

[![Live Demo](https://img.shields.io/badge/Live_Demo-ita--cadastral--studio.vercel.app-06b6d4?style=for-the-badge&logo=vercel&logoColor=white)](https://ita-cadastral-studio.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/badge/Version-3.3.7-emerald.svg)](https://github.com/life2allsofts/ITA-Cadastral-Studio)
[![Release Tag](https://img.shields.io/badge/Tag-from_MapForge_to_ITA--Cadastral--Studio-amber.svg)](https://github.com/life2allsofts/ITA-Cadastral-Studio)
[![Tests](https://img.shields.io/badge/Tests-Vitest_Verified-brightgreen.svg)](https://github.com/life2allsofts/ITA-Cadastral-Studio)
[![React](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Leaflet](https://img.shields.io/badge/Leaflet-GIS_Mapping-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Proj4js](https://img.shields.io/badge/Proj4js-Ghana_Grid-0055FF?style=for-the-badge)](https://github.com/proj4js/proj4js)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)

> **Live Demo**: **[https://ita-cadastral-studio.vercel.app](https://ita-cadastral-studio.vercel.app)**  
> **Research-Backed**: Built on peer-reviewed research by **Isaac Tetteh-Apotey** (*Geomatics Engineer & Software Developer, GhIS Member*), DOI: **[10.5281/zenodo.18133088](https://zenodo.org/doi/10.5281/zenodo.18133088)**.  
> **Technical Specification**: For full system architecture diagrams, file guides, and testing details, see **[`doc/Design-and-Testing.md`](./doc/Design-and-Testing.md)**.

---

## Table of Contents

- [Release v3.3.7 — `'from MapForge to ITA-Cadastral-Studio'`](#release-v337--from-mapforge-to-ita-cadastral-studio)
- [Previous Release Highlights (v3.1.4 – v3.3.6)](#previous-release-highlights-v314--v336)
- [Cadastral Studio CAD Capabilities](#cadastral-studio-cad-capabilities)
- [Surveyor COGO & Traverse Calculations](#surveyor-cogo--traverse-calculations)
- [Cadastral Site Plan Studio (A4–A0 & Scale Grid Controls)](#cadastral-site-plan-studio-a4a0--scale-grid-controls)
- [Dual Grid Overlays (EPSG:2136 & WGS84)](#dual-grid-overlays-epsg2136--wgs84)
- [Research & Standards](#research--standards)
- [How to Run Locally & Execute Tests](#how-to-run-locally--execute-tests)
- [Export Formats](#export-formats)
- [License & Citation](#license--citation)

---

## Release v3.3.7 — `'from MapForge to ITA-Cadastral-Studio'`

1. **Full Platform Rebrand & New Visual Identity (`BrandLogo.tsx`, `favicon.svg`)**:
   - Renamed the application, package manifest, HTML metadata, UI headers, drawers, CAD studio menus, DXF/DWG metadata headers, AutoLISP bundle (`public/ITACAD/`), and persistent `localStorage` keys to **ITA-Cadastral-Studio**.
   - Introduced a custom vector brand mark featuring a Ghana Grid frame, cadastral parcel outline with corner beacons, center crosshair, and directional North arrowhead.

2. **Immediate Greeting Dashboard Launch (User Guide On-Demand)**:
   - Removed the automatic startup User Guide and entry popup so every user opens directly onto the **ITA-Cadastral-Studio** greeting workspace with direct workflow actions (`Import CSV`, `Enter Coordinates Manually`, `Area Polygon Tool`, and `Load Standard Sample`).
   - The Interactive User Guide opens strictly when clicked from the header **Guide** button, top menu bar, or navigation drawers.

3. **Ghana Technical Guidelines (2008) & Professional Responsibility Framing**:
   - Aligned copy across UI, documentation, CAD outputs, and companion scripts to reference the **Ghana Technical Guidelines (2008)**.
   - Displays the licensed surveyor review notice clearly on the greeting dashboard, User Guide, and CAD export dialog: *"The resulting plans and data can be reviewed by licensed surveyors, who determine whether the source data and generated output are suitable for their intended purpose."*

---

## Previous Release Highlights (v3.1.4 – v3.3.6)

### Version 3.3.6
1. **500 ft Centralization Rounding & Truncated Index Grid Lines**:
   - When a parcel does not sit centered within four standard `1,000 ft` grid lines, auto-centralization snaps grid bounds to fixed **500 ft multiples** (e.g. `901500–902500 E` and `218500–219500 N`) and captures intermediate `1,000 ft` index grid lines (`902000 E`, `219000 N`) as perimeter stubs clamped with a `20 ft` buffer so they never cross through the parcel (`Auto`, `Always`, `Off`).
2. **Switchable Grid Line Styles (`border_trimmed` vs `edge_ticks`)**:
   - **Full-to-Border Trimmed (`border_trimmed`)**: Grid lines extend to the sheet inner borders via `ResizeObserver` measurements and trim cleanly around centered `${e} E` / `${n} N` labels via `computeTrimmedSegments1D`.
   - **Edge Ticks (`edge_ticks`)**: Classic neatline edge-stop ticks with coordinate labels outside the grid edge.
3. **Standardized True North Arrow Meridian Caption**:
   - Default 3-line caption (`Bearings referred to / Meridian 1° West / National Grid`) with multi-line editor and upper-left margin clearance.
4. **960 ft Auto-Wrapping Plan Data Table, 8-Way Resizing & Clean PNGs**:
   - DXF/DWG Plan Data Table bounded to **960 ft** (`20 ft` grid insets) with word-wrapping, configurable text height (default **10**), 8-way interactive resizing, `.no-print` handle hiding for artifact-free PNG exports, and **Control Point → First Corner** automatically on Row 1.
5. **AutoCAD AC1015 `MTEXT` Serialization, `_Layout` Fix & Paper Multi-Scale Sizing (`A4`–`A0`)**:
   - Restored `MTEXT` entities, fixed `AC1015` group `330` owner handles, normalized `_Layout` bundler prefixes (`ensureAcadClassNamesNormalized`), defaulted CAD grid net and labels ON, and scaled A4 base bounds (`2,253 ft × 1,534 ft`) dynamically across `A3`–`A0`.

### Version 3.3.3 – 3.3.5
- Standardized base A4 layout dimensions (`2,253 ft × 1,534 ft`), default Grid text height `20`, Corner Label text height `10`, double-click canvas text-height editing, Whole Circle Bearing `056°01'` (`dm`) & 1-decimal distance defaults, centered North Arrow spacing (`118 ft`), editable `NB: COORDINATES ARE BASED ON NEW CORS` footnote, and Diagram of Survey `NOT DRAWN TO SCALE` notice.

### Version 3.3.0 – 3.3.2
- Established the Site Plan Generator workspace with 3-pathway coordinate entry (`Northings, Eastings, Label` CSV import, manual table, and GIS Area Polygon tool) plus corner-pull resizable Plan Data Table with proportional typography and 1-click `2-Grid` fit.

### Version 3.2.0 – 3.2.9
- Added **Diagram of Survey (Not to Scale)** with radiation rays and `<<` / `>>` closure tie, movable control/closure stations, **Regional Number** batch prefix replacement, outward corner label alignment, peg-and-dot boundary style with inward pink/red inset ribbon, **Road Reservation & Right-of-Way** system (transparent corridors, continuous/flush extensions, inner net-deeded-area deductions, DXF `ROADS` layer), and real-time `localStorage` auto-save.

### Version 3.1.4 – 3.1.9
- Added **Advanced CAD Modification & OSNAP Suite** (`Move`, `Copy`, `Rotate`, `Trim`, `Extend`, `Offset`, `Split`, `Join`, Endpoint/Midpoint/Intersection/Polar tracking), **Surveyor COGO & Bowditch Adjustment**, **Building Corner Coordinate Extraction**, **Live Area Measurement**, **Ghana Town Geocoding Search**, movable floating HUDs, and `ErrorBoundary` recovery.

---

## Cadastral Studio CAD Capabilities

### 1. Vector Drafting Stage
- **Precision Grid Snapping**: Snaps cursor to 1,000 ft, 500 ft, or 100 ft Ghana Grid intervals.
- **Vertex & Object Snapping**: Snaps to existing beacon pillars and boundary segment midpoints.
- **Live Distance Measuring**: Click any two locations to preview real-time horizontal distance in survey feet and meters.
- **Rubber-band Drafting**: Interactive visual feedback while drafting boundary polylines and road centerlines.

### 2. Advanced CAD Tooling & OSNAP
- **Modify Suite**: Move, Copy, Rotate, Trim, Extend, Offset/Setbacks, Split, and Join.
- **Multi-Mode OSNAP**: Endpoint, Midpoint, Intersection, Polar Tracking ($15^\circ/30^\circ/45^\circ/60^\circ/90^\circ$), and Ghana Grid snaps.
- **Surveyor CLI Terminal**: Resizable, undockable console for radiating points, running Bowditch adjustments, and computing inverse bearings.

---

## Surveyor COGO & Traverse Calculations

### Forward Radiation Formula
Given base point $(E_0, N_0)$, Whole Circle Bearing $\theta$, and horizontal distance $L$:
$$\Delta E = L \cdot \sin(\theta), \quad \Delta N = L \cdot \cos(\theta)$$
$$E_1 = E_0 + \Delta E, \quad N_1 = N_0 + \Delta N$$

### Bowditch (Compass Rule) Traverse Adjustment
Distributes linear misclosure proportionally based on the length of each survey leg:
$$C_{E_i} = - \left( \frac{L_i}{\sum L} \right) \cdot \text{Misclosure}_E, \quad C_{N_i} = - \left( \frac{L_i}{\sum L} \right) \cdot \text{Misclosure}_N$$
$$\text{Linear Misclosure} = \sqrt{\Delta E_{\text{total}}^2 + \Delta N_{\text{total}}^2}, \quad \text{Precision Ratio} = 1 : \left( \frac{\sum L}{\text{Misclosure}} \right)$$

---

## Cadastral Site Plan Studio (A4–A0 & Scale Grid Controls)

ITA-Cadastral-Studio generates cadastral site plans formatted with reference to the **Ghana Technical Guidelines (2008)**:

- **Scale Selector & Grid Intervals**: Supports **1:1,250** through **1:100,000** with automatic interval calibration and custom $E_{\min}, E_{\max}, N_{\min}, N_{\max}$ controls.
- **Multi-Paper Support (A4–A0)**: Automatically scales sheet framing and grid cell counts (`A4` `1×1` up to `A0` `7×7`) with 1-click Auto-Centralize.
- **Interactive Canvas Editing**: Drag the Plan Data Table (8-way resize with auto-wrap), North Arrow, beacon labels, and grid text; double-click marginalia or text elements to edit in place.
- **Clean Printing & Raster/Vector Export**: Isolated `@media print` PDF output, clean PNG rendering, and AutoCAD DXF/DWG generation.

---

## Dual Grid Overlays (EPSG:2136 & WGS84)

- **Ghana National Grid (EPSG:2136)**: Gold/amber grid lines with Easting/Northing labels along the bottom and right edges (`ft E` and `ft N`).
- **Geographic Graticule (WGS84)**: Cyan lines with Latitude/Longitude labels along the left and top edges.

---

## Research & Standards

**Research Title**: *Bridging the Desktop-Mobile Divide: Regional Optimization of Ghana's National Grid for Mobile and Web Applications*  
**Author**: Isaac Tetteh-Apotey (*Geomatics Engineer & Software Developer, GhIS Member*)  
**DOI**: [10.5281/zenodo.18133088](https://zenodo.org/doi/10.5281/zenodo.18133088)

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

## How to Run Locally & Execute Tests

```bash
git clone https://github.com/life2allsofts/ITA-Cadastral-Studio.git
cd ITA-Cadastral-Studio
npm install
npm run dev      # Start local Vite dev server on http://localhost:3000
npm test         # Run full automated Vitest suite
npm run lint     # TypeScript check
npm run build    # Production bundle into dist/
```

---

## Export Formats

| Format | Extension | Intended Use |
| :--- | :--- | :--- |
| **AutoCAD DXF / DWG** | `.dxf` / `.dwg` | AutoCAD, Civil 3D, QGIS, Carlson Survey |
| **Cadastral Site Plan** | `.pdf` / `.png` | Site plan printing and supporting utility/land applications |
| **GeoJSON** | `.geojson` | Web GIS, PostGIS, Mapbox, Leaflet |
| **KML / KMZ** | `.kml` | Google Earth Pro |
| **Survey CSV** | `.csv` | Total station data tables (`northing, easting, beacon`) |
| **CodeToMap TS** | `.ts` | TypeScript / JavaScript coordinate arrays |
| **BibTeX** | `.bib` | Academic research citations |

---

## License & Citation

Licensed under the **MIT License**.

```bibtex
@software{tetteh_apotey_ita_cadastral_studio_2026,
  author = {Tetteh-Apotey, Isaac},
  title = {ITA-Cadastral-Studio: From coordinate data or field capture to a cadastral plan},
  year = {2026},
  publisher = {GitHub / Zenodo},
  doi = {10.5281/zenodo.18133088},
  url = {https://github.com/life2allsofts/ITA-Cadastral-Studio}
}
```

<div align="center">
  <sub>Designed & engineered for Geomatics Engineers, Licensed Surveyors, and Geospatial Developers</sub>
</div>
