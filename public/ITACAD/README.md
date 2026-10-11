# ITA CAD 🗺️📐

**The Professional Web GIS & Cadastral Surveying CAD Studio — with Seamless Ghana Grid (EPSG:2136), Surveyor COGO Suite, Bowditch Traverse Adjustment, AutoCAD DXF Interoperability, Advanced CAD OSNAP Tools, and Statutory Lands Commission Site Plan Generator.**

*Powered by the MapForge engine. Conceived and engineered by Isaac Tetteh-Apotey.*

**AutoCAD command:** `ITACAD` · **Short alias:** `ITA`

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/badge/Version-3.3.1-emerald.svg)](https://github.com/life2allsofts/MapForge)
[![AutoLISP](https://img.shields.io/badge/AutoLISP-AutoCAD_Companion-amber?style=for-the-badge)](https://www.autodesk.com/)

> 🎓 **Research-Backed**: Built on peer-reviewed research by **Isaac Tetteh-Apotey** (*Geomatics Engineer & Software Developer, GhIS Member*), DOI: **[10.5281/zenodo.18133088](https://zenodo.org/doi/10.5281/zenodo.18133088)**.

---

## 🎯 Overview

**ITA CAD** bridges the desktop-mobile and GIS-CAD divide for geomatics engineers, licensed surveyors, cartographers, and land administrators. It brings desktop-caliber CAD surveying workflows directly into a fast, modern browser interface **and** into AutoCAD via a native AutoLISP companion — preserving statutory compliance with the **Survey and Mapping Division of the Lands Commission (Ghana)** and standard CAD tools (AutoCAD, Civil 3D, QGIS, Carlson Survey).

---

## 🇬🇭 AutoLISP Companion — ITA CAD for AutoCAD

**Ship the same statutory Lands Commission site plan directly inside AutoCAD, Civil 3D, BricsCAD, ZWCAD, or Carlson Survey — with one command.**

### Command reference

| Command | Description |
| :--- | :--- |
| `ITACAD` | Main entry point — prompts for CSV, paper, scale, interval |
| `ITA` | Short alias — identical to `ITACAD` |
| `APPLOAD` | Load `ITACAD.lsp` (loads all companion files automatically) |

### Installation

1. Copy the whole `ITA-CAD/` (or `ITACAD/`) folder anywhere on your PC:
   ```
   C:\ITA-CAD\
     ITACAD.lsp
     mf-core.lsp
     mf-layout.lsp
     mf-draw-grid.lsp
     mf-draw-boundary.lsp
     mf-draw-header.lsp
     mf-draw-table.lsp
     mf-draw-footer.lsp
     mf-draw-diagram.lsp
     vivian.csv
     sample-6pt.csv
     README.md
   ```
2. In AutoCAD: `APPLOAD` → **Browse** → `ITACAD.lsp` → **Load**.
3. Type **`ITACAD`** (or `ITA`) at the command line.

`ITACAD.lsp` automatically loads all eight `mf-*.lsp` companion files from the
same folder it was loaded from. You do **not** need to add the folder to
AutoCAD's Support File Search Path.

### Example

```
Command: ITACAD
ITA CAD — Select Survey CSV:  <browse to vivian.csv>
Paper size [A4/A3/A2/A1/A0] <A4>: A4
Scale 1:[1250/2500/5000/10000/25000/50000/100000] <2500>: 2500
Grid interval in feet <1000>: 1000
Clear previous ITA CAD layer contents first? [Yes/No] <No>: Y
```

The routine draws the complete A4 statutory sheet at 1:1 in Model Space:
outer neatline, title block, 3-column locality band, statutory 1,000 ft grid
with crosshair ticks, parcel polygon with red inset edging, beacon symbols
with outward labels, bearing/distance annotations, Plan Data table, north
arrow, scale bar, and 3-column Lands Commission footer. If your CSV contains
a control station it also draws the Diagram of Survey as a second sheet.

### Printable output

Because the drawing is at 1:1 in Ghana survey feet, produce the printable
sheet using a Layout with a viewport at the chosen scale:

1. Right-click a layout tab → **New Layout**
2. **Page Setup Manager** → Paper `A4`, Portrait, Plot Scale `1:1`
3. Create a viewport with `MVIEW` covering the page
4. Set the viewport scale to `1:2500`
5. Pan to frame the sheet, then lock the viewport

`PLOT` → PDF now produces a sheet identical to the browser output.

### CUI integration (ribbon / toolbar button)

Add a Command to a CUI panel with this macro:

```
^C^C(if (not c:ITACAD) (load "C:/ITA-CAD/ITACAD.lsp"));ITACAD
```

Give it a compass-rose icon and name it **ITA CAD**.

### Layer reference

| Layer | Purpose |
| :--- | :--- |
| `SURVEY_BOUNDARY` | Main parcel polyline |
| `SURVEY_EDGE` | Statutory pink/red inset edging |
| `BEACONS` | Beacon symbols |
| `BEACON_LABELS` | Beacon name text |
| `BEARINGS_DISTANCES` | Bearing/distance annotations on edges |
| `GRID_NET` | Grid square, crosshair ticks |
| `GRID_LABELS` | Coordinate numbers |
| `TITLE_BLOCK` | Title band and locality band |
| `TABLE` | Plan Data boundary schedule |
| `FOOTER` | 3-column statutory footer |
| `NORTH_ARROW` | Compass arrow and meridian caption |
| `SCALE_BAR` | Bar scale |
| `DIAGRAM` | Diagram of Survey |
| `ROADS` | (Reserved for road reservations) |

### Compatibility

Tested and confirmed on AutoCAD 2016–2025, Civil 3D 2016–2025,
BricsCAD V20–V24, ZWCAD 2020–2024, Carlson Survey 2020–2024. Pure vanilla
AutoLISP — no third-party libraries required, no `vla-*` dependencies.

---

## 📄 License & Citation

Licensed under the **MIT License**.

```bibtex
@software{tetteh_apotey_ita_cad_2026,
  author       = {Tetteh-Apotey, Isaac},
  title        = {{ITA CAD}: The Professional Web GIS \& Cadastral Surveying CAD Studio},
  year         = {2026},
  publisher    = {GitHub / Zenodo},
  doi          = {10.5281/zenodo.18133088},
  url          = {https://github.com/life2allsofts/MapForge},
  note         = {AutoCAD command: ITACAD. Powered by the MapForge engine.}
}
```

---

<div align="center">
  <sub>Designed & engineered for Geomatics Engineers, Licensed Surveyors, and Geospatial Developers 🇬🇭</sub>
</div>
