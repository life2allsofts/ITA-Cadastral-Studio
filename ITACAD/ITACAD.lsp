;;; ==========================================================================
;;; ITA CAD — ITACAD.lsp
;;; Main AutoCAD Companion Entry Point & Command Runner
;;; Conceived & Engineered by Isaac Tetteh-Apotey (GhIS Member, Geomatics Eng.)
;;;
;;; Usage:
;;;   1. In AutoCAD, run APPLOAD and load ITACAD.lsp
;;;   2. Type ITACAD or ITA to start the generator
;;; ==========================================================================

(vl-load-com)

;;; --- Auto-Detect Directory & Load Companion Modules ---
(defun mf:load-companions (/ dir fList fPath)
  (setq dir (vl-filename-directory (findfile "ITACAD.lsp")))
  (if (or (null dir) (= dir ""))
    (setq dir "."))
  
  (setq fList '("mf-core.lsp"
                "mf-layout.lsp"
                "mf-draw-grid.lsp"
                "mf-draw-boundary.lsp"
                "mf-draw-header.lsp"
                "mf-draw-table.lsp"
                "mf-draw-footer.lsp"
                "mf-draw-diagram.lsp"))

  (foreach f fList
    (setq fPath (strcat dir "/" f))
    (if (findfile fPath)
      (load fPath)
      (if (findfile f)
        (load f)
        (prompt (strcat "\n[ITA CAD Warning] Could not locate: " f)))))
)

;; Load companions immediately upon APPLOAD
(mf:load-companions)

;;; --- Main Command Function ---
(defun c:ITACAD (/ oldOsm oldCmd csvFile allRows corners controlPt closurePt paperChoice scaleChoice gridInterval clearChoice bbox cells gridExtents textHt)
  (setq oldOsm (getvar "OSMODE")
        oldCmd (getvar "CMDECHO"))
  (setvar "CMDECHO" 0)
  (setvar "OSMODE" 0)

  (prompt "\n======================================================================")
  (prompt "\n  ITA CAD 🗺️📐 — Statutory Lands Commission Site Plan Generator")
  (prompt "\n  Ghana Grid (EPSG:2136) | Surveyor COGO | Diagram of Survey")
  (prompt "\n======================================================================")

  ;; 1. Prompt for Survey CSV File
  (setq csvFile (getfiled "ITA CAD — Select Survey CSV" "" "csv;txt;dat" 4))
  (if (or (null csvFile) (= csvFile ""))
    (progn
      (prompt "\n[ITA CAD] Canceled by user.")
      (setvar "OSMODE" oldOsm)
      (setvar "CMDECHO" oldCmd)
      (exit)))

  ;; Read and parse CSV
  (setq allRows (mf:read-csv csvFile))
  (if (or (null allRows) (< (length allRows) 3))
    (progn
      (prompt "\n[ITA CAD Error] CSV must contain at least 3 valid coordinates.")
      (setvar "OSMODE" oldOsm)
      (setvar "CMDECHO" oldCmd)
      (exit)))

  ;; Filter points by role
  (setq corners (vl-remove-if '(lambda (r) (or (eq (nth 3 r) 'control) (eq (nth 3 r) 'closure))) allRows)
        controlPt (car (vl-remove-if-not '(lambda (r) (eq (nth 3 r) 'control)) allRows))
        closurePt (car (vl-remove-if-not '(lambda (r) (eq (nth 3 r) 'closure)) allRows)))

  (if (< (length corners) 3)
    ;; If roles left less than 3 corners, use all rows as corners
    (setq corners allRows))

  ;; 2. Prompt Paper Size
  (initget "A4 A3 A2 A1 A0")
  (setq paperChoice (getkword "\nPaper size [A4/A3/A2/A1/A0] <A4>: "))
  (if (null paperChoice) (setq paperChoice "A4"))

  ;; 3. Prompt Scale Ratio
  (initget "1250 2500 5000 10000 25000 50000 100000")
  (setq scaleChoice (getkword "\nScale 1:[1250/2500/5000/10000/25000/50000/100000] <2500>: "))
  (if (null scaleChoice) (setq scaleChoice "2500"))
  (setq scaleChoice (atoi scaleChoice))

  ;; 4. Prompt Grid Interval
  (initget (+ 2 4))
  (setq gridInterval (getreal "\nGrid interval in feet <1000>: "))
  (if (null gridInterval) (setq gridInterval 1000.0))

  ;; 5. Prompt to clear previous layer contents
  (initget "Yes No")
  (setq clearChoice (getkword "\nClear previous ITA CAD layer contents first? [Yes/No] <No>: "))
  (if (and clearChoice (= (strcase clearChoice) "YES"))
    (progn
      (prompt "\n[ITA CAD] Clearing previous ITA CAD elements...")
      (command "._ERASE" (ssget "X" '((8 . "SURVEY_BOUNDARY,SURVEY_EDGE,BEACONS,BEACON_LABELS,BEARINGS_DISTANCES,GRID_NET,GRID_LABELS,TITLE_BLOCK,TABLE,FOOTER,NORTH_ARROW,SCALE_BAR,DIAGRAM"))) "")
    ))

  ;; 6. Compute Layout & Extents
  (setq bbox (mf:bbox-corners corners)
        cells (mf:paper-grid-cells paperChoice)
        gridExtents (mf:calc-grid-extents bbox gridInterval cells))

  ;; Text height proportional to scale in model space feet (standard 2.5mm text = scale * 0.0025 * 3.28084 ft)
  (setq textHt (* scaleChoice 0.0082))
  (if (< textHt 10.0) (setq textHt 10.0))

  (prompt "\n[ITA CAD] Drawing statutory Lands Commission site plan...")

  ;; 7. Draw All Sheet Elements
  (mf:draw-grid gridExtents gridInterval scaleChoice textHt)
  (mf:draw-boundary corners textHt)
  (mf:draw-header gridExtents scaleChoice textHt)
  (mf:draw-table corners gridExtents textHt)
  (mf:draw-footer gridExtents textHt)

  ;; 8. Draw Diagram of Survey if control point exists
  (if controlPt
    (mf:draw-diagram controlPt closurePt corners gridExtents textHt))

  ;; 9. Frame in Model Space
  (command "._ZOOM" "_E")

  (setvar "OSMODE" oldOsm)
  (setvar "CMDECHO" oldCmd)

  (prompt "\n======================================================================")
  (prompt "\n  [ITA CAD] Statutory Site Plan generated successfully!")
  (prompt "\n  - Paper Format: ") (prompt paperChoice)
  (prompt "\n  - Scale: 1 : ") (prompt (itoa scaleChoice))
  (prompt "\n  - Grid: 1,000 ft Ghana National Grid (EPSG:2136)")
  (if controlPt
    (prompt "\n  - Diagram of Survey: Drawn with radiation rays and closure tie"))
  (prompt "\n  Tip: Create an A4 Paper Space Layout with viewport scale 1:")
  (prompt (itoa scaleChoice))
  (prompt " to print.")
  (prompt "\n======================================================================\n")
  (princ)
)

;;; --- Short Command Alias ---
(defun c:ITA ()
  (c:ITACAD)
)

(prompt "\n[ITA CAD] Ready! Type ITACAD or ITA to generate a statutory site plan.")
(princ)
