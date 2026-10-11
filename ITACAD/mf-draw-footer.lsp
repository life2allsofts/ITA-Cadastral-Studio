;;; ==========================================================================
;;; ITA CAD — mf-draw-footer.lsp
;;; Statutory 3-Column Lands Commission Footer (Surveyor, Approved Seal, Director)
;;; Conceived & Engineered by Isaac Tetteh-Apotey (GhIS Member, Geomatics Eng.)
;;; ==========================================================================

;;; --- Draw Statutory 3-Column Lands Commission Footer ---
(defun mf:draw-footer (gridExtents textHt / gEmin gEmax gNmin gNmax fW fH fX fY colW c1X c2X c3X)
  (setq gEmin (nth 0 gridExtents)
        gEmax (nth 1 gridExtents)
        gNmin (nth 2 gridExtents)
        gNmax (nth 3 gridExtents)
        fW (- gEmax gEmin)
        fH (* 5.0 textHt)
        fX gEmin
        fY (- gNmin (* 16.0 textHt))
        colW (/ fW 3.0)
        c1X (+ fX (/ colW 2.0))
        c2X (+ fX colW (/ colW 2.0))
        c3X (+ fX (* 2.0 colW) (/ colW 2.0)))

  (mf:ensure-layer "FOOTER" 7)

  ;; Outer 3-column container
  (command "._RECTANG" (list fX fY 0.0) (list (+ fX fW) (+ fY fH) 0.0))
  (command "._LINE" (list (+ fX colW) fY 0.0) (list (+ fX colW) (+ fY fH) 0.0) "")
  (command "._LINE" (list (+ fX (* 2.0 colW)) fY 0.0) (list (+ fX (* 2.0 colW)) (+ fY fH) 0.0) "")

  ;; --- Column 1: Licensed Surveyor Certificate ---
  (command "._TEXT" "_J" "_MC" (list c1X (+ fY (* 4.2 textHt)) 0.0) (* 0.7 textHt) 0.0 "SURVEYED BY:")
  (command "._TEXT" "_J" "_MC" (list c1X (+ fY (* 3.3 textHt)) 0.0) (* 0.6 textHt) 0.0 "I certify that this survey was executed")
  (command "._TEXT" "_J" "_MC" (list c1X (+ fY (* 2.5 textHt)) 0.0) (* 0.6 textHt) 0.0 "strictly according to Survey Regulations.")
  (command "._TEXT" "_J" "_MC" (list c1X (+ fY (* 1.4 textHt)) 0.0) (* 0.65 textHt) 0.0 "...............................................")
  (command "._TEXT" "_J" "_MC" (list c1X (+ fY (* 0.6 textHt)) 0.0) (* 0.7 textHt) 0.0 "LICENSED SURVEYOR  (GhIS)")

  ;; --- Column 2: Approved Seal Stamping Box ---
  (command "._TEXT" "_J" "_MC" (list c2X (+ fY (* 4.2 textHt)) 0.0) (* 0.7 textHt) 0.0 "APPROVED")
  ;; Seal border
  (command "._RECTANG"
           (list (- c2X (* 2.2 textHt)) (+ fY (* 1.0 textHt)) 0.0)
           (list (+ c2X (* 2.2 textHt)) (+ fY (* 3.6 textHt)) 0.0))
  (command "._TEXT" "_J" "_MC" (list c2X (+ fY (* 2.3 textHt)) 0.0) (* 0.6 textHt) 0.0 "[ OFFICIAL SEAL ]")
  (command "._TEXT" "_J" "_MC" (list c2X (+ fY (* 0.5 textHt)) 0.0) (* 0.6 textHt) 0.0 "DATE: .................. / 2026")

  ;; --- Column 3: Regional Surveyor / Director of Surveys ---
  (command "._TEXT" "_J" "_MC" (list c3X (+ fY (* 4.2 textHt)) 0.0) (* 0.7 textHt) 0.0 "LANDS COMMISSION")
  (command "._TEXT" "_J" "_MC" (list c3X (+ fY (* 3.0 textHt)) 0.0) (* 0.6 textHt) 0.0 "SURVEY & MAPPING DIVISION")
  (command "._TEXT" "_J" "_MC" (list c3X (+ fY (* 1.7 textHt)) 0.0) (* 0.65 textHt) 0.0 "...............................................")
  (command "._TEXT" "_J" "_MC" (list c3X (+ fY (* 0.9 textHt)) 0.0) (* 0.7 textHt) 0.0 "REGIONAL SURVEYOR, GAR")
  (command "._TEXT" "_J" "_MC" (list c3X (+ fY (* 0.3 textHt)) 0.0) (* 0.6 textHt) 0.0 "For: Director of Surveys")
)

(princ "\n[ITA CAD] Footer drawing module mf-draw-footer.lsp loaded.")
(princ)
