;;; ==========================================================================
;;; ITA CAD — mf-draw-diagram.lsp
;;; Diagram of Survey (Not to Scale) with Control Station & Double-Arrow Rays
;;; Conceived & Engineered by Isaac Tetteh-Apotey (GhIS Member, Geomatics Eng.)
;;; ==========================================================================

;;; --- Draw Diagram of Survey as a Secondary Cadastral Sheet ---
(defun mf:draw-diagram (controlPt closurePt corners gridExtents textHt / gEmin gEmax gNmin gNmax dShiftX diagEmin diagEmax diagNmin diagNmax cPt clPt p c dist brg brgDms midPt angDeg arrLen)
  (if (null controlPt)
    (prompt "\n[ITA CAD] No Control Station found. Skipping Diagram of Survey.")
    (progn
      (setq gEmin (nth 0 gridExtents)
            gEmax (nth 1 gridExtents)
            gNmin (nth 2 gridExtents)
            gNmax (nth 3 gridExtents)
            ;; Place diagram sheet to the right of main site plan sheet
            dShiftX (+ (- gEmax gEmin) (* 12.0 textHt))
            diagEmin (+ gEmin dShiftX)
            diagEmax (+ gEmax dShiftX)
            diagNmin gNmin
            diagNmax gNmax)

      (mf:ensure-layer "DIAGRAM" 6)

      ;; 1. Diagram Sheet Border
      (command "._RECTANG" (list diagEmin diagNmin 0.0) (list diagEmax diagNmax 0.0))

      ;; 2. Diagram Title Header
      (command "._TEXT" "_J" "_MC"
               (list (/ (+ diagEmin diagEmax) 2.0) (- diagNmax (* 2.0 textHt)) 0.0)
               (* 1.1 textHt)
               0.0
               "DIAGRAM OF SURVEY")
      (command "._TEXT" "_J" "_MC"
               (list (/ (+ diagEmin diagEmax) 2.0) (- diagNmax (* 3.5 textHt)) 0.0)
               (* 0.75 textHt)
               0.0
               "(NOT DRAWN TO SCALE)")

      ;; Control Point Location (shifted onto diagram sheet)
      (setq cPt (list (+ (cadr controlPt) dShiftX) (car controlPt) 0.0))

      ;; Draw Control Station Base Symbol (Triangle + Circle)
      (command "._CIRCLE" cPt (* 0.6 textHt))
      (command "._POLYGON" 3 "_I" cPt (* 1.2 textHt))
      (command "._TEXT" "_J" "_TC" (list (car cPt) (- (cadr cPt) (* 1.5 textHt)) 0.0) (* 0.8 textHt) 0.0 (nth 2 controlPt))

      ;; 3. Radiating Rays to Parcel Corners
      (foreach c corners
        (setq p (list (+ (cadr c) dShiftX) (car c) 0.0)
              dist (mf:dist cPt p)
              brg (mf:bearing-rad cPt p)
              brgDms (mf:format-dms brg)
              midPt (list (/ (+ (car cPt) (car p)) 2.0) (/ (+ (cadr cPt) (cadr p)) 2.0) 0.0))
        
        ;; Draw radiation ray
        (command "._LINE" cPt p "")
        
        ;; Arrowhead at corner end pointing towards corner
        (setq arrLen (* 0.6 textHt))
        (command "._LINE" p (polar p (+ brg (* 0.85 pi)) arrLen) "")
        (command "._LINE" p (polar p (- brg (* 0.85 pi)) arrLen) "")

        ;; Bearing & Distance annotation along ray
        (setq angDeg (* (atan (- (cadr p) (cadr cPt)) (- (car p) (car cPt))) (/ 180.0 pi)))
        (if (or (> angDeg 90.0) (< angDeg -90.0)) (setq angDeg (+ angDeg 180.0)))
        (command "._TEXT" "_J" "_BC" (polar midPt (+ (* angDeg (/ pi 180.0)) (/ pi 2.0)) (* 0.3 textHt)) (* 0.65 textHt) angDeg (strcat brgDms "  " (rtos dist 2 2) "'")))

      ;; 4. Closure Station and Tie Ray (with double arrows << / >>)
      (if closurePt
        (progn
          (setq clPt (list (+ (cadr closurePt) dShiftX) (car closurePt) 0.0)
                dist (mf:dist cPt clPt)
                brg (mf:bearing-rad cPt clPt)
                brgDms (mf:format-dms brg)
                midPt (list (/ (+ (car cPt) (car clPt)) 2.0) (/ (+ (cadr cPt) (cadr clPt)) 2.0) 0.0)
                arrLen (* 0.7 textHt))
          
          ;; Station symbol (Square + Circle)
          (command "._CIRCLE" clPt (* 0.5 textHt))
          (command "._POLYGON" 4 "_C" clPt (* 0.9 textHt))
          (command "._TEXT" "_J" "_TC" (list (car clPt) (- (cadr clPt) (* 1.2 textHt)) 0.0) (* 0.8 textHt) 0.0 (nth 2 closurePt))

          ;; Tie line from Control to Closure
          (command "._LINE" cPt clPt "")

          ;; Double Arrowheads (<< and >>) along line
          (command "._LINE" midPt (polar midPt (+ brg (* 0.8 pi)) arrLen) "")
          (command "._LINE" midPt (polar midPt (- brg (* 0.8 pi)) arrLen) "")
          (setq p2 (polar midPt brg (* 1.0 textHt)))
          (command "._LINE" p2 (polar p2 (+ brg (* 0.8 pi)) arrLen) "")
          (command "._LINE" p2 (polar p2 (- brg (* 0.8 pi)) arrLen) "")

          ;; Annotation
          (setq angDeg (* (atan (- (cadr clPt) (cadr cPt)) (- (car clPt) (car cPt))) (/ 180.0 pi)))
          (if (or (> angDeg 90.0) (< angDeg -90.0)) (setq angDeg (+ angDeg 180.0)))
          (command "._TEXT" "_J" "_BC" (polar midPt (+ (* angDeg (/ pi 180.0)) (/ pi 2.0)) (* 0.3 textHt)) (* 0.7 textHt) angDeg (strcat "CLOSURE CHECK: " brgDms "  " (rtos dist 2 2) "'"))
        ))

      ;; 5. Diagram Parcel Polyline Outline
      (command "._PLINE")
      (foreach c corners
        (command (list (+ (cadr c) dShiftX) (car c) 0.0)))
      (command "_C")
    )
  )
)

(princ "\n[ITA CAD] Diagram drawing module mf-draw-diagram.lsp loaded.")
(princ)
