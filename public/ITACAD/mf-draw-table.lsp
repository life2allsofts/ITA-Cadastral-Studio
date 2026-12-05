;;; ==========================================================================
;;; ITA CAD — mf-draw-table.lsp
;;; Cadastral Plan Data boundary schedule table with bearings and acreage
;;; Conceived & Engineered by Isaac Tetteh-Apotey (GhIS Member, Geomatics Eng.)
;;; ==========================================================================

;;; --- Draw Boundary Schedule Table ---
(defun mf:draw-table (corners gridExtents textHt / gEmin gEmax gNmin gNmax tW tH startPt curY rowH n i j c1 c2 p1 p2 dist brg brgDms areaInfo)
  (setq gEmin (nth 0 gridExtents)
        gEmax (nth 1 gridExtents)
        gNmin (nth 2 gridExtents)
        gNmax (nth 3 gridExtents)
        n (length corners)
        rowH (* 1.1 textHt)
        tW (* 14.0 textHt)
        tH (* (+ n 3.5) rowH)
        startPt (list (+ gEmin (* 0.8 textHt)) (- gNmin (* 3.5 textHt)) 0.0)
        curY (cadr startPt))

  (mf:ensure-layer "TABLE" 7)

  ;; Outer boundary box
  (command "._RECTANG" (list (car startPt) (- curY tH) 0.0) (list (+ (car startPt) tW) curY 0.0))

  ;; Table Title
  (command "._TEXT" "_J" "_MC" (list (+ (car startPt) (/ tW 2.0)) (- curY (* 0.6 rowH)) 0.0) (* 0.85 textHt) 0.0 "PLAN DATA (BOUNDARY SCHEDULE)")
  (command "._LINE" (list (car startPt) (- curY (* 1.1 rowH)) 0.0) (list (+ (car startPt) tW) (- curY (* 1.1 rowH)) 0.0) "")
  (setq curY (- curY (* 1.1 rowH)))

  ;; Column Headers: FROM | TO | BEARING | DIST (FT) | DIST (M)
  (command "._TEXT" "_J" "_MC" (list (+ (car startPt) (* 1.2 textHt)) (- curY (* 0.5 rowH)) 0.0) (* 0.65 textHt) 0.0 "FROM")
  (command "._TEXT" "_J" "_MC" (list (+ (car startPt) (* 3.6 textHt)) (- curY (* 0.5 rowH)) 0.0) (* 0.65 textHt) 0.0 "TO")
  (command "._TEXT" "_J" "_MC" (list (+ (car startPt) (* 7.2 textHt)) (- curY (* 0.5 rowH)) 0.0) (* 0.65 textHt) 0.0 "BEARING")
  (command "._TEXT" "_J" "_MC" (list (+ (car startPt) (* 10.6 textHt)) (- curY (* 0.5 rowH)) 0.0) (* 0.65 textHt) 0.0 "DIST (FT)")
  (command "._TEXT" "_J" "_MC" (list (+ (car startPt) (* 13.0 textHt)) (- curY (* 0.5 rowH)) 0.0) (* 0.65 textHt) 0.0 "DIST (M)")
  (command "._LINE" (list (car startPt) (- curY rowH) 0.0) (list (+ (car startPt) tW) (- curY rowH) 0.0) "")
  (setq curY (- curY rowH))

  ;; Data Rows
  (setq i 0)
  (while (< i n)
    (setq j (rem (1+ i) n))
    (setq c1 (nth i corners)
          c2 (nth j corners)
          p1 (list (cadr c1) (car c1) 0.0)
          p2 (list (cadr c2) (car c2) 0.0)
          dist (mf:dist p1 p2)
          brg (mf:bearing-rad p1 p2)
          brgDms (mf:format-dms brg))
    
    (command "._TEXT" "_J" "_MC" (list (+ (car startPt) (* 1.2 textHt)) (- curY (* 0.5 rowH)) 0.0) (* 0.65 textHt) 0.0 (nth 2 c1))
    (command "._TEXT" "_J" "_MC" (list (+ (car startPt) (* 3.6 textHt)) (- curY (* 0.5 rowH)) 0.0) (* 0.65 textHt) 0.0 (nth 2 c2))
    (command "._TEXT" "_J" "_MC" (list (+ (car startPt) (* 7.2 textHt)) (- curY (* 0.5 rowH)) 0.0) (* 0.65 textHt) 0.0 brgDms)
    (command "._TEXT" "_J" "_MR" (list (+ (car startPt) (* 11.5 textHt)) (- curY (* 0.5 rowH)) 0.0) (* 0.65 textHt) 0.0 (rtos dist 2 2))
    (command "._TEXT" "_J" "_MR" (list (+ (car startPt) (* 13.7 textHt)) (- curY (* 0.5 rowH)) 0.0) (* 0.65 textHt) 0.0 (rtos (* dist 0.3048) 2 2))

    (command "._LINE" (list (car startPt) (- curY rowH) 0.0) (list (+ (car startPt) tW) (- curY rowH) 0.0) "")
    (setq curY (- curY rowH))
    (setq i (1+ i)))

  ;; Total Area Footer Row
  (setq areaInfo (mf:calc-area (mapcar '(lambda (c) (list (cadr c) (car c) 0.0)) corners)))
  (command "._TEXT" "_J" "_MC"
           (list (+ (car startPt) (/ tW 2.0)) (- curY (* 0.6 rowH)) 0.0)
           (* 0.7 textHt)
           0.0
           (strcat "TOTAL AREA: " (rtos (cadr areaInfo) 2 3) " ACRES (" (rtos (caddr areaInfo) 2 3) " HECTARES)"))
)

(princ "\n[ITA CAD] Table drawing module mf-draw-table.lsp loaded.")
(princ)
