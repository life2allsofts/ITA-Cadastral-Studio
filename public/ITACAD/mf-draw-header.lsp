;;; ==========================================================================
;;; ITA CAD — mf-draw-header.lsp
;;; Cadastral Title Block, Republic of Ghana banner, True North, and Bar Scale
;;; Conceived & Engineered by Isaac Tetteh-Apotey (GhIS Member, Geomatics Eng.)
;;; ==========================================================================

;;; --- Draw Cadastral Title Block and Locality Band ---
(defun mf:draw-header (gridExtents scale textHt / gEmin gEmax gNmin gNmax midX topY bH pTop1 pTop2)
  (setq gEmin (nth 0 gridExtents)
        gEmax (nth 1 gridExtents)
        gNmin (nth 2 gridExtents)
        gNmax (nth 3 gridExtents)
        midX (/ (+ gEmin gEmax) 2.0)
        topY (+ gNmax (* 4.0 textHt))
        bH (* 3.5 textHt))

  (mf:ensure-layer "TITLE_BLOCK" 7)

  ;; Outer title box
  (command "._RECTANG" (list gEmin topY 0.0) (list gEmax (+ topY bH) 0.0))

  ;; Republic of Ghana & Plan of Land Header
  (command "._TEXT" "_J" "_MC" (list midX (+ topY (* 2.4 textHt)) 0.0) (* 1.2 textHt) 0.0 "REPUBLIC OF GHANA")
  (command "._TEXT" "_J" "_MC" (list midX (+ topY (* 1.1 textHt)) 0.0) (* 1.5 textHt) 0.0 "PLAN OF LAND")

  ;; Locality and District Subtitle
  (command "._TEXT" "_J" "_MC" (list midX (- topY (* 1.0 textHt)) 0.0) (* 0.85 textHt) 0.0 "LOCALITY: ACCRA METROPOLITAN  |  REGION: GREATER ACCRA")
  (command "._TEXT" "_J" "_MC" (list midX (- topY (* 2.2 textHt)) 0.0) (* 0.8 textHt) 0.0 (strcat "SCALE  1 : " (itoa scale) "  |  GRID: GHANA NATIONAL GRID (EPSG:2136)"))

  ;; North Arrow on NORTH_ARROW layer
  (mf:ensure-layer "NORTH_ARROW" 7)
  (setq pTop1 (list (- gEmax (* 3.0 textHt)) (+ topY (* 1.7 textHt)) 0.0))
  (command "._LINE" pTop1 (list (car pTop1) (+ (cadr pTop1) (* 2.5 textHt)) 0.0) "")
  (command "._SOLID"
           (list (- (car pTop1) (* 0.4 textHt)) (+ (cadr pTop1) (* 1.2 textHt)) 0.0)
           (list (car pTop1) (+ (cadr pTop1) (* 2.5 textHt)) 0.0)
           (list (+ (car pTop1) (* 0.4 textHt)) (+ (cadr pTop1) (* 1.2 textHt)) 0.0)
           (list (car pTop1) (+ (cadr pTop1) (* 2.5 textHt)) 0.0)
           "")
  (command "._TEXT" "_J" "_BC" (list (car pTop1) (+ (cadr pTop1) (* 2.8 textHt)) 0.0) (* 0.9 textHt) 0.0 "N")
  (command "._TEXT" "_J" "_TC" (list (car pTop1) (- (cadr pTop1) (* 0.2 textHt)) 0.0) (* 0.6 textHt) 0.0 "GRID")

  ;; Scale Bar on SCALE_BAR layer
  (mf:ensure-layer "SCALE_BAR" 7)
  (setq pTop2 (list (+ gEmin (* 1.0 textHt)) (+ topY (* 1.0 textHt)) 0.0))
  (command "._RECTANG" pTop2 (list (+ (car pTop2) (* 5.0 textHt)) (+ (cadr pTop2) (* 0.4 textHt)) 0.0))
  (command "._SOLID"
           pTop2
           (list (+ (car pTop2) (* 2.5 textHt)) (cadr pTop2) 0.0)
           (list (car pTop2) (+ (cadr pTop2) (* 0.4 textHt)) 0.0)
           (list (+ (car pTop2) (* 2.5 textHt)) (+ (cadr pTop2) (* 0.4 textHt)) 0.0)
           "")
  (command "._TEXT" "_J" "_TC" (list (+ (car pTop2) (* 2.5 textHt)) (- (cadr pTop2) (* 0.2 textHt)) 0.0) (* 0.6 textHt) 0.0 "BAR SCALE (FEET)")
)

(princ "\n[ITA CAD] Header drawing module mf-draw-header.lsp loaded.")
(princ)
