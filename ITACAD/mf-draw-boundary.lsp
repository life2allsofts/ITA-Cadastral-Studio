;;; ==========================================================================
;;; ITA CAD — mf-draw-boundary.lsp
;;; Parcel boundary polyline, statutory red edging ribbon, beacons, and bearings
;;; Conceived & Engineered by Isaac Tetteh-Apotey (GhIS Member, Geomatics Eng.)
;;; ==========================================================================

;;; --- Draw Parcel Boundary, Red Inset Edging, Beacons, and Bearing/Distances ---
(defun mf:draw-boundary (corners textHt / n i j c1 c2 p1 p2 midPt dist brg brgDms distStr angDeg offDist centroidPt vx vy vlen offPt)
  (setq n (length corners))
  (if (< n 3)
    (prompt "\nError: At least 3 parcel corners required.")
    (progn
      ;; 1. Draw Main Parcel Polyline on SURVEY_BOUNDARY
      (mf:ensure-layer "SURVEY_BOUNDARY" 7)
      (command "._PLINE")
      (foreach c corners
        (command (list (cadr c) (car c) 0.0)))
      (command "_C") ;; Close polyline

      ;; 2. Inset Edging Ribbon on SURVEY_EDGE (Red, Color 1)
      (mf:ensure-layer "SURVEY_EDGE" 1)
      (setq offDist (* 0.4 textHt))
      ;; Generate inward offset using entlast
      (command "._OFFSET" offDist (entlast) (mf:centroid (mapcar '(lambda (c) (list (cadr c) (car c) 0.0)) corners)) "")

      ;; 3. Corner Beacons and Outward Labels
      (setq centroidPt (mf:centroid (mapcar '(lambda (c) (list (cadr c) (car c) 0.0)) corners)))
      (foreach c corners
        (setq p1 (list (cadr c) (car c) 0.0))
        ;; Draw circular beacon symbol
        (mf:ensure-layer "BEACONS" 2)
        (command "._CIRCLE" p1 (* 0.35 textHt))

        ;; Compute outward vector away from centroid
        (setq vx (- (car p1) (car centroidPt))
              vy (- (cadr p1) (cadr centroidPt))
              vlen (sqrt (+ (* vx vx) (* vy vy))))
        (if (> vlen 0.0)
          (setq offPt (list (+ (car p1) (* (/ vx vlen) (* 1.4 textHt)))
                            (+ (cadr p1) (* (/ vy vlen) (* 1.4 textHt)))
                            0.0))
          (setq offPt (list (+ (car p1) (* 1.2 textHt)) (+ (cadr p1) (* 1.2 textHt)) 0.0)))

        ;; Place corner label
        (mf:ensure-layer "BEACON_LABELS" 3)
        (command "._TEXT" "_J" "_MC" offPt (* 0.85 textHt) 0.0 (nth 2 c))
      )

      ;; 4. Edge Annotations (Bearing and Distance)
      (mf:ensure-layer "BEARINGS_DISTANCES" 4)
      (setq i 0)
      (while (< i n)
        (setq j (rem (1+ i) n))
        (setq c1 (nth i corners)
              c2 (nth j corners)
              p1 (list (cadr c1) (car c1) 0.0)
              p2 (list (cadr c2) (car c2) 0.0)
              dist (mf:dist p1 p2)
              brg (mf:bearing-rad p1 p2)
              brgDms (mf:format-dms brg)
              distStr (strcat (rtos dist 2 2) "' (" (rtos (* dist 0.3048) 2 2) "m)")
              midPt (list (/ (+ (car p1) (car p2)) 2.0)
                          (/ (+ (cadr p1) (cadr p2)) 2.0)
                          0.0))
        
        ;; Text rotation aligned to line angle
        (setq angDeg (* (atan (- (cadr p2) (cadr p1)) (- (car p2) (car p1))) (/ 180.0 pi)))
        (if (or (> angDeg 90.0) (< angDeg -90.0))
          (setq angDeg (+ angDeg 180.0)))

        ;; Bearing on one side, distance on the other
        (command "._TEXT" "_J" "_BC" (polar midPt (+ (* angDeg (/ pi 180.0)) (/ pi 2.0)) (* 0.3 textHt)) (* 0.75 textHt) angDeg brgDms)
        (command "._TEXT" "_J" "_TC" (polar midPt (- (* angDeg (/ pi 180.0)) (/ pi 2.0)) (* 0.3 textHt)) (* 0.7 textHt) angDeg distStr)

        (setq i (1+ i)))
    )
  )
)

(princ "\n[ITA CAD] Boundary drawing module mf-draw-boundary.lsp loaded.")
(princ)
