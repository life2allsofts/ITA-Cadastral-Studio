;;; ==========================================================================
;;; ITA CAD — mf-core.lsp
;;; Core mathematical utilities, layer management, and CSV ingestion
;;; Conceived & Engineered by Isaac Tetteh-Apotey (GhIS Member, Geomatics Eng.)
;;; ==========================================================================

(vl-load-com)

;;; --- Layer Creation Helper ---
(defun mf:ensure-layer (layName layColor / layTbl)
  (if (null (tblobjname "LAYER" layName))
    (command "._LAYER" "_M" layName "_C" (itoa layColor) layName "")
    (command "._LAYER" "_T" layName "_ON" layName "")
  )
  layName
)

;;; --- String Split Helper (Comma, Tab, Semicolon) ---
(defun mf:split-str (str delims / len i char cur res)
  (setq len (strlen str)
        i 1
        cur ""
        res '())
  (while (<= i len)
    (setq char (substr str i 1))
    (if (vl-string-search char delims)
      (progn
        (setq res (cons (vl-string-trim " \t\r\n" cur) res))
        (setq cur ""))
      (setq cur (strcat cur char)))
    (setq i (1+ i)))
  (if (> (strlen cur) 0)
    (setq res (cons (vl-string-trim " \t\r\n" cur) res)))
  (reverse res)
)

;;; --- Distance in 2D (Feet) ---
(defun mf:dist (p1 p2 / dx dy)
  (setq dx (- (car p2) (car p1))
        dy (- (cadr p2) (cadr p1)))
  (sqrt (+ (* dx dx) (* dy dy)))
)

;;; --- Whole Circle Bearing (WCB: 0 = North, clockwise, in radians) ---
(defun mf:bearing-rad (p1 p2 / dx dy rad)
  (setq dx (- (car p2) (car p1))
        dy (- (cadr p2) (cadr p1)))
  ;; AutoCAD angle: 0 = East, counterclockwise.
  ;; Survey WCB: 0 = North, clockwise.
  ;; dx = Dist * sin(WCB), dy = Dist * cos(WCB)
  (setq rad (atan dx dy))
  (if (< rad 0.0) (setq rad (+ rad (* 2.0 pi))))
  rad
)

;;; --- Format Radians to DMS string: DDD° MM' SS" ---
(defun mf:format-dms (rad / deg totalSec d m s dStr mStr sStr)
  (setq deg (* rad (/ 180.0 pi)))
  (if (< deg 0.0) (setq deg (+ deg 360.0)))
  (if (>= deg 360.0) (setq deg (- deg 360.0)))
  (setq totalSec (fix (+ 0.5 (* deg 3600.0))))
  (setq d (/ totalSec 3600)
        m (/ (rem totalSec 3600) 60)
        s (rem totalSec 60))
  (setq dStr (itoa d)
        mStr (if (< m 10) (strcat "0" (itoa m)) (itoa m))
        sStr (if (< s 10) (strcat "0" (itoa s)) (itoa s)))
  (strcat dStr "%%d " mStr "' " sStr "\"")
)

;;; --- Polygon Area (Shoelace Formula) in Sq Ft, Acres, Hectares ---
(defun mf:calc-area (pts / n sum i j p1 p2 sqft)
  (setq n (length pts)
        sum 0.0
        i 0)
  (while (< i n)
    (setq j (rem (1+ i) n))
    (setq p1 (nth i pts)
          p2 (nth j pts))
    (setq sum (+ sum (- (* (car p1) (cadr p2)) (* (car p2) (cadr p1)))))
    (setq i (1+ i)))
  (setq sqft (abs (/ sum 2.0)))
  (list sqft
        (/ sqft 43560.0)      ;; Acres
        (/ sqft 107639.104))  ;; Hectares
)

;;; --- Calculate Centroid of Points ---
(defun mf:centroid (pts / n sx sy pt)
  (setq n (float (length pts))
        sx 0.0
        sy 0.0)
  (foreach pt pts
    (setq sx (+ sx (car pt))
          sy (+ sy (cadr pt))))
  (list (/ sx n) (/ sy n) 0.0)
)

;;; --- Ingest Survey CSV File ---
;;; Format: Northings, Eastings, Label (or tab-separated)
;;; Returns list of records: ((northing easting label role) ...)
(defun mf:read-csv (filename / f line tokens v1 v2 lbl n e role allRows is6Pt idx res)
  (if (null (findfile filename))
    (progn (prompt (strcat "\nError: File not found: " filename)) nil)
    (progn
      (setq f (open filename "r")
            allRows '())
      (while (setq line (read-line f))
        (setq line (vl-string-trim " \t\r\n" line))
        (if (> (strlen line) 0)
          (progn
            (setq tokens (mf:split-str line ",\t;"))
            (if (>= (length tokens) 2)
              (progn
                (setq v1 (distof (nth 0 tokens) 2)
                      v2 (distof (nth 1 tokens) 2)
                      lbl (if (>= (length tokens) 3) (nth 2 tokens) ""))
                ;; If first row is a header (non-numeric), skip it
                (if (and v1 v2)
                  (progn
                    (setq n (max v1 v2)   ;; Northing is larger in Ghana Grid (~300,000 - 1,400,000)
                          e (min v1 v2))  ;; Easting is smaller (~1,000,000 - 1,400,000 or ~300,000)
                    ;; In official Ghana Grid standard format:
                    ;; Column 1 = Northings, Column 2 = Eastings
                    (setq n v1
                          e v2)
                    (if (= lbl "")
                      (setq lbl (strcat "PT" (itoa (1+ (length allRows))))))
                    (setq allRows (cons (list n e lbl 'corner) allRows)))))))))
      (close f)
      (setq allRows (reverse allRows))

      ;; Classify roles: if 6 or more points, row 0 is control, last row is closure
      (if (>= (length allRows) 6)
        (progn
          (setq res '()
                idx 0)
          (foreach row allRows
            (cond
              ((= idx 0)
               (setq res (cons (list (nth 0 row) (nth 1 row) (nth 2 row) 'control) res)))
              ((= idx (1- (length allRows)))
               (setq res (cons (list (nth 0 row) (nth 1 row) (nth 2 row) 'closure) res)))
              (t
               (setq res (cons (list (nth 0 row) (nth 1 row) (nth 2 row) 'corner) res))))
            (setq idx (1+ idx)))
          (reverse res))
        allRows)
    )
  )
)

(princ "\n[ITA CAD] Core module mf-core.lsp loaded.")
(princ)
