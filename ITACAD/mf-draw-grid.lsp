;;; ==========================================================================
;;; ITA CAD — mf-draw-grid.lsp
;;; Statutory Ghana Grid (EPSG:2136) Net, ticks, and graticule annotation
;;; Conceived & Engineered by Isaac Tetteh-Apotey (GhIS Member, Geomatics Eng.)
;;; ==========================================================================

;;; --- Draw Grid Net with Crosshair Ticks and Coordinate Labels ---
(defun mf:draw-grid (gridExtents interval scale textHt / gEmin gEmax gNmin gNmax e n tickLen p1 p2 p3 p4 lbl)
  (setq gEmin (nth 0 gridExtents)
        gEmax (nth 1 gridExtents)
        gNmin (nth 2 gridExtents)
        gNmax (nth 3 gridExtents)
        tickLen (* 0.008 (- gEmax gEmin)))
  (if (< tickLen 15.0) (setq tickLen 15.0))

  ;; 1. Draw Outer Grid Neatline Rectangle
  (mf:ensure-layer "GRID_NET" 8)
  (command "._RECTANG" (list gEmin gNmin 0.0) (list gEmax gNmax 0.0))

  ;; 2. Draw Internal Grid Lines or Crosshair Ticks
  (setq e (+ gEmin interval))
  (while (< e gEmax)
    ;; Vertical grid line or ticks
    (command "._LINE" (list e gNmin 0.0) (list e (+ gNmin tickLen) 0.0) "")
    (command "._LINE" (list e gNmax 0.0) (list e (- gNmax tickLen) 0.0) "")
    
    (setq n (+ gNmin interval))
    (while (< n gNmax)
      ;; Crosshair tick at internal intersection
      (command "._LINE" (list (- e (/ tickLen 2.0)) n 0.0) (list (+ e (/ tickLen 2.0)) n 0.0) "")
      (command "._LINE" (list e (- n (/ tickLen 2.0)) 0.0) (list e (+ n (/ tickLen 2.0)) 0.0) "")
      (setq n (+ n interval)))
    (setq e (+ e interval)))

  (setq n (+ gNmin interval))
  (while (< n gNmax)
    ;; Horizontal edge ticks
    (command "._LINE" (list gEmin n 0.0) (list (+ gEmin tickLen) n 0.0) "")
    (command "._LINE" (list gEmax n 0.0) (list (- gEmax tickLen) n 0.0) "")
    (setq n (+ n interval)))

  ;; 3. Coordinate Labels along Neatline
  (mf:ensure-layer "GRID_LABELS" 7)
  (setq e gEmin)
  (while (<= e gEmax)
    (setq lbl (strcat (rtos e 2 0) " E"))
    ;; Bottom label
    (command "._TEXT" "_J" "_TC" (list e (- gNmin (* 1.2 textHt)) 0.0) textHt 0.0 lbl)
    ;; Top label
    (command "._TEXT" "_J" "_BC" (list e (+ gNmax (* 1.2 textHt)) 0.0) textHt 0.0 lbl)
    (setq e (+ e interval)))

  (setq n gNmin)
  (while (<= n gNmax)
    (setq lbl (strcat (rtos n 2 0) " N"))
    ;; Left label
    (command "._TEXT" "_J" "_MR" (list (- gEmin (* 1.2 textHt)) n 0.0) textHt 0.0 lbl)
    ;; Right label
    (command "._TEXT" "_J" "_ML" (list (+ gEmax (* 1.2 textHt)) n 0.0) textHt 0.0 lbl)
    (setq n (+ n interval)))
)

(princ "\n[ITA CAD] Grid drawing module mf-draw-grid.lsp loaded.")
(princ)
