;;; ==========================================================================
;;; ITA CAD — mf-layout.lsp
;;; Paper layout specifications, grid extents, and spatial auto-framing
;;; Conceived & Engineered by Isaac Tetteh-Apotey (GhIS Member, Geomatics Eng.)
;;; ==========================================================================

;;; --- Get paper grid cell configuration ---
;;; Returns (numCellsX numCellsY)
(defun mf:paper-grid-cells (paperSize / sz)
  (setq sz (strcase paperSize))
  (cond
    ((= sz "A4") '(1 1))
    ((= sz "A3") '(2 2))
    ((= sz "A2") '(3 3))
    ((= sz "A1") '(5 5))
    ((= sz "A0") '(7 7))
    (t '(1 1))
  )
)

;;; --- Calculate Bounding Box of Survey Corner Points ---
;;; Points format: ((northing easting label role) ...)
(defun mf:bbox-corners (corners / minE maxE minN maxN c e n)
  (if (null corners)
    nil
    (progn
      (setq minE (cadr (car corners))
            maxE minE
            minN (car (car corners))
            maxN minN)
      (foreach c corners
        (setq n (car c)
              e (cadr c))
        (if (< e minE) (setq minE e))
        (if (> e maxE) (setq maxE e))
        (if (< n minN) (setq minN n))
        (if (> n maxN) (setq maxN n)))
      (list minE maxE minN maxN)))
)

;;; --- Standardize Grid Boundaries to Multiple of interval (default 1000 ft) ---
(defun mf:calc-grid-extents (bbox interval cells / minE maxE minN maxN spanE spanN numX numY gEmin gNmin gEmax gNmax)
  (setq minE (nth 0 bbox)
        maxE (nth 1 bbox)
        minN (nth 2 bbox)
        maxN (nth 3 bbox)
        numX (nth 0 cells)
        numY (nth 1 cells))
  ;; Align minE and minN to lower interval boundary
  (setq gEmin (* (fix (/ minE interval)) interval))
  (if (> gEmin minE) (setq gEmin (- gEmin interval)))
  
  (setq gNmin (* (fix (/ minN interval)) interval))
  (if (> gNmin minN) (setq gNmin (- gNmin interval)))

  ;; Ensure grid spans at least numX * interval and numY * interval
  (setq gEmax (+ gEmin (* numX interval))
        gNmax (+ gNmin (* numY interval)))
  
  ;; Center if bbox is smaller or adjust if bbox exceeds
  (while (< gEmax maxE)
    (setq gEmax (+ gEmax interval)))
  (while (< gNmax maxN)
    (setq gNmax (+ gNmax interval)))

  (list gEmin gEmax gNmin gNmax)
)

(princ "\n[ITA CAD] Layout module mf-layout.lsp loaded.")
(princ)
