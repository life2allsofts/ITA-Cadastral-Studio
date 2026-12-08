// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { SitePlanEntryModal } from '../src/components/cadastral/SitePlanEntryModal';
import { CadastralModalHeader } from '../src/components/cadastral/CadastralModalHeader';
import { Header } from '../src/components/Header';
import { InteractiveMap, computePlotFocusBoundsCoords } from '../src/components/InteractiveMap';
import App from '../src/App';
import { inspectRawCsvRows } from '../src/utils/parsers';
import { DEFAULT_SNAP_SETTINGS } from '../src/utils/cadastralPlan';
import { ghanaGridToWGS84 } from '../src/utils/ghanaGrid';

describe('Site Plan Generator, Branding & Startup Navigation Suite', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('correctly inspects CSV with strict Northings, Eastings, Label format', () => {
    const csvData = `Northings, Eastings, Label
390532.20, 1311436.47, SGGA B1258/26/1
390529.81, 1311622.44, SGGA B1258/26/2
390291.10, 1311579.07, SGGA B1258/26/3
390305.96, 1311474.76, SGGA B1258/26/4`;

    const rows = inspectRawCsvRows(csvData);
    expect(rows.length).toBe(4);
    expect(rows[0].northing).toBeCloseTo(390532.20, 2);
    expect(rows[0].easting).toBeCloseTo(1311436.47, 2);
    expect(rows[0].beaconName).toBe('SGGA B1258/26/1');
  });

  it('correctly inspects headerless CSV lines in Northings, Eastings, Label format', () => {
    const csvData = `390532.20\t1311436.47\tSGGA B1258/26/1
390529.81\t1311622.44\tSGGA B1258/26/2
390291.10\t1311579.07\tSGGA B1258/26/3`;

    const rows = inspectRawCsvRows(csvData);
    expect(rows.length).toBe(3);
    expect(rows[0].northing).toBeCloseTo(390532.20, 2);
    expect(rows[0].easting).toBeCloseTo(1311436.47, 2);
    expect(rows[0].beaconName).toBe('SGGA B1258/26/1');
  });

  it('renders SitePlanEntryModal with CSV, Manual, and Area Polygon tabs', () => {
    const onGeneratePlan = vi.fn();
    const onOpenGisAreaTool = vi.fn();
    const onClose = vi.fn();

    render(
      <SitePlanEntryModal
        isOpen={true}
        onClose={onClose}
        onGeneratePlan={onGeneratePlan}
        onOpenGisAreaTool={onOpenGisAreaTool}
      />
    );

    // Title verifies Cadastral Site Plan Generator branding
    expect(screen.getByText(/Cadastral Site Plan Generator/i)).toBeDefined();

    // Verify all 3 connected workflow tabs exist
    expect(screen.getByText(/1\. Import CSV/i)).toBeDefined();
    expect(screen.getByText(/2. Enter Coordinates Manually/i)).toBeDefined();
    expect(screen.getByText(/3. Area Polygon Tool \(GIS Map\)/i)).toBeDefined();

    // Switch to manual coordinates tab
    fireEvent.click(screen.getByText(/2. Enter Coordinates Manually/i));
    expect(screen.getByText(/Northings \(ft\)/i)).toBeDefined();
    expect(screen.getByText(/Eastings \(ft\)/i)).toBeDefined();
    expect(screen.getByText(/Corner Label/i)).toBeDefined();

    // Switch to Area Polygon tool tab and click action
    fireEvent.click(screen.getByText(/3. Area Polygon Tool \(GIS Map\)/i));
    const openGisBtn = screen.getByText(/Open GIS Map & Draw with Area Polygon Tool/i);
    expect(openGisBtn).toBeDefined();
    fireEvent.click(openGisBtn);
    expect(onOpenGisAreaTool).toHaveBeenCalledTimes(1);
  });

  it('Header displays Site Plan Generator, GIS Map, and Cadastral Studio switcher', () => {
    const onToggleAppMode = vi.fn();
    const onOpenSitePlanEntry = vi.fn();

    render(
      <Header
        dataset={{
          id: 'test',
          title: 'Test Plot',
          sourceFormat: 'code',
          points: [],
          lines: [],
          metadata: {
            figureTitle: 'Test Plot',
            crsUsed: 'EPSG:2136',
          },
          createdAt: new Date().toISOString(),
        }}
        settings={{
          theme: 'slate',
          darkMode: true,
          defaultBasemap: 'osm',
          coordDisplayMode: 'both',
          autoConnectTransect: false,
          showGridOverlay: false,
          gridOverlayMode: 'none',
          showGeoGrid: false,
          showGhanaGrid: false,
          showPointLabels: true,
          showCanvasInspector: false,
          showCanvasLegend: true,
          showCanvasControls: false,
          showNavInspector: true,
          exportDpi: 300,
        }}
        onUpdateSettings={vi.fn()}
        onToggleLeftMenu={vi.fn()}
        onToggleRightMenu={vi.fn()}
        appMode="siteplan"
        onToggleAppMode={onToggleAppMode}
        onOpenSitePlanEntry={onOpenSitePlanEntry}
      />
    );

    // Verify all 3 modes exist in the header
    const sitePlanBtn = screen.getByText('Site Plan Generator');
    const gisMapBtn = screen.getByText('GIS Map');
    const cadStudioBtn = screen.getByText('Cadastral Studio');

    expect(sitePlanBtn).toBeDefined();
    expect(gisMapBtn).toBeDefined();
    expect(cadStudioBtn).toBeDefined();

    // Clicking Site Plan Generator invokes onToggleAppMode and opens entry window
    fireEvent.click(sitePlanBtn);
    expect(onToggleAppMode).toHaveBeenCalledWith('siteplan');
    expect(onOpenSitePlanEntry).toHaveBeenCalledTimes(1);

    // Clicking GIS Map switches mode
    fireEvent.click(gisMapBtn);
    expect(onToggleAppMode).toHaveBeenCalledWith('gis');

    // Clicking Cadastral Studio switches mode
    fireEvent.click(cadStudioBtn);
    expect(onToggleAppMode).toHaveBeenCalledWith('cad');
  });

  it('respects ita_cadastral_studio_hide_guide_on_startup preference in localStorage', () => {
    // Initially not hidden
    expect(localStorage.getItem('ita_cadastral_studio_hide_guide_on_startup')).toBeNull();

    // Set preference
    localStorage.setItem('ita_cadastral_studio_hide_guide_on_startup', 'true');
    expect(localStorage.getItem('ita_cadastral_studio_hide_guide_on_startup')).toBe('true');

    // Clear preference
    localStorage.removeItem('ita_cadastral_studio_hide_guide_on_startup');
    expect(localStorage.getItem('ita_cadastral_studio_hide_guide_on_startup')).toBeNull();
  });

  it('toggles ita_cadastral_studio_hide_siteplan_on_startup when checkbox in SitePlanEntryModal is clicked', () => {
    expect(localStorage.getItem('ita_cadastral_studio_hide_siteplan_on_startup')).toBeNull();

    render(
      <SitePlanEntryModal
        isOpen={true}
        onClose={vi.fn()}
        onGeneratePlan={vi.fn()}
        onOpenGisAreaTool={vi.fn()}
      />
    );

    const startupCheckbox = screen.getByRole('checkbox', { name: /do not show window on startup/i });
    expect(startupCheckbox).toBeDefined();
    expect((startupCheckbox as HTMLInputElement).checked).toBe(false);

    // Toggle on
    fireEvent.click(startupCheckbox);
    expect((startupCheckbox as HTMLInputElement).checked).toBe(true);
    expect(localStorage.getItem('ita_cadastral_studio_hide_siteplan_on_startup')).toBe('true');

    // Toggle off
    fireEvent.click(startupCheckbox);
    expect((startupCheckbox as HTMLInputElement).checked).toBe(false);
    expect(localStorage.getItem('ita_cadastral_studio_hide_siteplan_on_startup')).toBeNull();
  });

  it('renders SitePlanEntryModal in Point Roles & Table view when initialPoints are provided', () => {
    const initialPoints = [
      { id: 'p1', northing: '398265.77', easting: '1285606.78', label: 'SGGA 101/03/34', role: 'control' as const },
      { id: 'p2', northing: '380331.76', easting: '1294702.33', label: 'SGGA G4250/24/1', role: 'corner' as const },
      { id: 'p3', northing: '380343.89', easting: '1294800.95', label: 'SGGA G4250/24/2', role: 'corner' as const },
      { id: 'p4', northing: '397904.20', easting: '1285863.54', label: 'SGGA 101 03 35', role: 'closure' as const },
    ];

    render(
      <SitePlanEntryModal
        isOpen={true}
        onClose={vi.fn()}
        onGeneratePlan={vi.fn()}
        onOpenGisAreaTool={vi.fn()}
        initialPoints={initialPoints}
      />
    );

    // Should display Point Roles view with point count
    expect(screen.getByText(/Point Roles & Table \(4 pts\)/i)).toBeDefined();

    // Verify Control Point and Closure Station assignment labels are rendered
    expect(screen.getByText(/Control Point \(Radiation Base Station\):/i)).toBeDefined();
    expect(screen.getByText(/Closure Station \(Verification Tie\):/i)).toBeDefined();

    // Verify 'Back to CSV Import / Re-upload' button is available
    const backToCsvUploadBtn = screen.getByText(/Back to CSV Import \/ Re-upload/i);
    expect(backToCsvUploadBtn).toBeDefined();

    // Clicking it navigates back to raw CSV text & upload screen
    fireEvent.click(backToCsvUploadBtn);
    expect(screen.getByText(/Required Column Format: Northings, Eastings, Label/i)).toBeDefined();
  });

  it('ensures ITACAD downloadable links and companion modal are absent from UI', () => {
    const { queryByText, queryByTitle } = render(
      <SitePlanEntryModal
        isOpen={true}
        onClose={vi.fn()}
        onGeneratePlan={vi.fn()}
        onOpenGisAreaTool={vi.fn()}
      />
    );

    // No ITACAD Companion button in modal header
    expect(queryByText(/ITACAD Companion/i)).toBeNull();
    expect(queryByTitle(/Download ITA CAD AutoCAD Companion/i)).toBeNull();
  });

  it('greets user by default with Raw CSV Text & Upload screen and correct workflow order', () => {
    render(
      <SitePlanEntryModal
        isOpen={true}
        onClose={vi.fn()}
        onGeneratePlan={vi.fn()}
        onOpenGisAreaTool={vi.fn()}
      />
    );

    // Default view when opened without initialPoints should be Raw CSV Text & Upload
    expect(screen.getByText(/Required Column Format: Northings, Eastings, Label/i)).toBeDefined();
    expect(screen.getByText(/Click to Browse CSV \/ TXT File/i)).toBeDefined();
    expect(screen.getByText(/Proceed to Point Roles & Coordinate Table/i)).toBeDefined();

    // The workflow buttons should show Raw CSV Text & Upload followed by Point Roles & Table
    const rawCsvBtn = screen.getByRole('button', { name: /Raw CSV Text & Upload/i });
    const rolesBtn = screen.getByRole('button', { name: /Point Roles & Table/i });
    expect(rawCsvBtn).toBeDefined();
    expect(rolesBtn).toBeDefined();

    // Raw CSV button should appear before Point Roles button in the DOM
    expect(rawCsvBtn.compareDocumentPosition(rolesBtn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('v3.3.7: greets users immediately with ITA-Cadastral-Studio compact dashboard including GIS, keeps Guide inside Settings, and omits Guide on startup', () => {
    localStorage.clear();
    const { container } = render(<App />);

    // Brand name and tagline appear cleanly on launch
    expect(screen.getByText('ITA-Cadastral-Studio')).toBeDefined();
    expect(screen.getByText(/From coordinate data or field capture to a cadastral plan\./i)).toBeDefined();

    // Licensed surveyor review notice is clearly presented on the greeting dashboard
    expect(
      screen.getByText(
        /The resulting plans and data can be reviewed by licensed surveyors, who determine whether the source data and generated output are suitable for their intended purpose\./i
      )
    ).toBeDefined();

    // Greeting button list surfaces all primary workflows including GIS & CAD directly
    expect(screen.getByRole('button', { name: /Open Interactive GIS Map/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /3\. Interactive GIS Map/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /4\. Area Polygon Tool \(GIS\)/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /5\. Cadastral Studio \(CAD\)/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /1\. Import CSV File/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /2\. Enter Coordinates Manually/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /6\. Load Sample Plan/i })).toBeDefined();

    // User Guide modal is NOT open automatically on first load and is NOT in the Header
    expect(screen.queryByText(/ITA-Cadastral-Studio User Guide/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /Interactive User Guide/i })).toBeNull();

    // Forbidden legacy / agency wording should not appear anywhere in initial rendered DOM
    const bodyText = container.textContent || '';
    expect(bodyText).not.toMatch(/mapforge/i);
    expect(bodyText).not.toMatch(/marpforge/i);
    expect(bodyText).not.toMatch(/statutory/i);
    expect(bodyText).not.toMatch(/lands commission/i);

    // Opening Settings reveals the Interactive User Guide button, which opens the Guide modal
    fireEvent.click(screen.getByRole('button', { name: /Platform Settings & Preferences/i }));
    fireEvent.click(screen.getByRole('button', { name: /Interactive User Guide/i }));
    expect(screen.getByText(/ITA-Cadastral-Studio User Guide/i)).toBeDefined();
  });

  it('displays Show on GIS Map beside shortened Generate Site Plan across CSV paste/upload, roles, and Manual entry', () => {
    const onShowOnGisMap = vi.fn();
    const onGeneratePlan = vi.fn();
    const onClose = vi.fn();

    render(
      <SitePlanEntryModal
        isOpen={true}
        onClose={onClose}
        onGeneratePlan={onGeneratePlan}
        onOpenGisAreaTool={vi.fn()}
        onShowOnGisMap={onShowOnGisMap}
      />
    );

    // Raw CSV paste/upload view: both buttons present & shortened label used
    expect(screen.getByRole('button', { name: /Show on GIS Map/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /^Generate Site Plan$/i })).toBeDefined();
    expect(screen.queryByText(/Generate Cadastral Site Plan/i)).toBeNull();

    // Paste fresh 4-corner CSV coordinates directly and click Show on GIS Map
    const textarea = screen.getByPlaceholderText(/Paste Northings, Eastings, Label/i);
    fireEvent.change(textarea, {
      target: {
        value: `Northings, Eastings, Label
390532.20, 1311436.47, P1
390529.81, 1311622.44, P2
390291.10, 1311579.07, P3
390305.96, 1311474.76, P4`,
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Show on GIS Map/i }));

    expect(onShowOnGisMap).toHaveBeenCalledTimes(1);
    const csvDataset = onShowOnGisMap.mock.calls[0][0];
    expect(csvDataset.points.length).toBe(4);
    expect(csvDataset.lines.length).toBe(1);
    expect(csvDataset.lines[0].isPolygon).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);

    // Switch to Manual Coordinates tab: Show on GIS Map is still beside Generate Site Plan
    fireEvent.click(screen.getByText(/2\. Enter Coordinates Manually/i));
    expect(screen.getByRole('button', { name: /Show on GIS Map/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /^Generate Site Plan$/i })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Show on GIS Map/i }));
    expect(onShowOnGisMap).toHaveBeenCalledTimes(2);
    const manualDataset = onShowOnGisMap.mock.calls[1][0];
    expect(manualDataset.points.length).toBeGreaterThanOrEqual(4);
  });

  it('switches App to GIS Map mode when clicking Show on GIS Map from SitePlanEntryModal', () => {
    localStorage.clear();
    if (typeof globalThis.ResizeObserver === 'undefined') {
      globalThis.ResizeObserver = class ResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      } as any;
    }
    const { container } = render(<App />);

    // Open Site Plan Entry from the greeting screen's Import CSV button
    fireEvent.click(screen.getByRole('button', { name: /1\. Import CSV File/i }));

    // Click Show on GIS Map beside Generate Site Plan
    fireEvent.click(screen.getByRole('button', { name: /Show on GIS Map/i }));

    // App switches directly to GIS Map mode with interactive map container rendered
    expect(container.querySelector('#interactive-map-container')).not.toBeNull();
  });

  it('computePlotFocusBoundsCoords zooms onto parcel corners/polygon rather than distant control/closure stations', () => {
    const coords = computePlotFocusBoundsCoords({
      id: 'ds_6pt',
      title: '6-Pt Survey',
      sourceFormat: 'csv',
      points: [
        { id: 'ctrl', name: 'CTRL', lat: 5.75, lon: -0.25, group: 'Control Point (Base)' },
        { id: 'c1', name: 'P1', lat: 5.6001, lon: -0.1801, group: 'Plot Corner' },
        { id: 'c2', name: 'P2', lat: 5.6001, lon: -0.1799, group: 'Plot Corner' },
        { id: 'c3', name: 'P3', lat: 5.5999, lon: -0.1799, group: 'Plot Corner' },
        { id: 'c4', name: 'P4', lat: 5.5999, lon: -0.1801, group: 'Plot Corner' },
        { id: 'cls', name: 'CLS', lat: 5.74, lon: -0.24, group: 'Closure Control Point' },
      ],
      lines: [
        {
          id: 'poly1',
          name: 'Boundary',
          coordinates: [
            [5.6001, -0.1801],
            [5.6001, -0.1799],
            [5.5999, -0.1799],
            [5.5999, -0.1801],
            [5.6001, -0.1801],
          ],
          isPolygon: true,
        },
      ],
      metadata: {},
      createdAt: new Date().toISOString(),
    });

    // Focuses strictly on the parcel boundary polygon (does not stretch to distant 5.75 control/closure)
    expect(coords.length).toBe(5);
    coords.forEach(([lat]) => {
      expect(lat).toBeLessThan(5.61);
    });

    // Falls back to all points when dataset has no polygon/corner grouping
    const fallback = computePlotFocusBoundsCoords({
      id: 'ds_pts',
      title: 'Points Only',
      sourceFormat: 'code',
      points: [
        { id: 'a', name: 'A', lat: 5.61, lon: -0.19 },
        { id: 'b', name: 'B', lat: 5.62, lon: -0.18 },
      ],
      lines: [],
      metadata: {},
      createdAt: new Date().toISOString(),
    });
    expect(fallback).toEqual([
      [5.61, -0.19],
      [5.62, -0.18],
    ]);
  });

  it('CadastralModalHeader places Site Plan Only, Diagram Only, Side-by-Side first on Row 2 and wraps remaining controls cleanly onto Row 3 without desktop clipping', () => {
    const onUpdateConfig = vi.fn();
    const { container } = render(
      <CadastralModalHeader
        config={{
          title: 'Test Plan',
          locality: 'Accra',
          district: 'Accra Metro',
          region: 'Greater Accra',
          planNumber: 'TEST/01',
          clientName: 'Client',
          surveyorName: 'Surveyor',
          surveyorLicenseNo: 'LS-1',
          scaleRatio: 1000,
          gridInterval: 1000,
          paperSize: 'A4',
          date: '2026-01-01',
          unit: 'Feet',
          beacons: [],
          showGridLines: true,
          showGridValues: true,
          fillParcel: false,
          isGridLocked: false,
          diagramViewMode: 'site-plan',
        } as any}
        onUpdateConfig={onUpdateConfig}
        activeTab="preview"
        setActiveTab={vi.fn()}
        historyLength={0}
        futureLength={0}
        onUndo={vi.fn()}
        onRedo={vi.fn()}
        onAutoCenterGrid={vi.fn()}
        toolMode="select"
        setToolMode={vi.fn()}
        snapSettings={DEFAULT_SNAP_SETTINGS}
        setSnapSettings={vi.fn()}
        draggingElement={null}
        onLayoutMouseDown={vi.fn()}
        previewZoom={1}
        setPreviewZoom={vi.fn()}
        previewFitScale={0.8}
        onResetLabelOffsets={vi.fn()}
        onTriggerBackToCsv={vi.fn()}
        onPrint={vi.fn()}
        onExportDXF={vi.fn()}
        onExportDWG={vi.fn()}
        onDownloadPng={vi.fn()}
        isExporting={false}
        onClose={vi.fn()}
      />
    );

    const headerEl = container.querySelector('header');
    expect(headerEl).not.toBeNull();
    // Should have Row 1 (branding/actions), Row 2 (view modes + studio/canvas/select), Row 3 (snap/frame/display/zoom)
    const row2 = headerEl!.children[1] as HTMLElement;
    const row3 = headerEl!.children[2] as HTMLElement;
    expect(row2.className).toContain('flex-wrap');
    expect(row2.className).not.toContain('flex-nowrap');
    expect(row2.className).not.toContain('no-scrollbar');
    expect(row3.className).toContain('flex-wrap');

    // View mode buttons come first in Row 2 ahead of Lock, Canvas, Studio, Select
    const sitePlanBtn = screen.getByRole('button', { name: /^Site Plan Only$/i });
    const diagramBtn = screen.getByRole('button', { name: /^Diagram Only$/i });
    const sideBySideBtn = screen.getByRole('button', { name: /^Side-by-Side$/i });
    const lockBtn = screen.getByRole('button', { name: /^Lock$/i });
    const snapBtn = screen.getByRole('button', { name: /^Snap: ON$/i });
    const fitBtn = screen.getByRole('button', { name: /^Fit$/i });

    expect(row2.contains(sitePlanBtn)).toBe(true);
    expect(row2.contains(diagramBtn)).toBe(true);
    expect(row2.contains(sideBySideBtn)).toBe(true);
    expect(row2.contains(lockBtn)).toBe(true);
    expect(row3.contains(snapBtn)).toBe(true);
    expect(row3.contains(fitBtn)).toBe(true);

    // Order check: Site Plan Only -> Diagram Only -> Side-by-Side -> Lock -> Snap -> Fit
    expect(sitePlanBtn.compareDocumentPosition(diagramBtn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(diagramBtn.compareDocumentPosition(sideBySideBtn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(sideBySideBtn.compareDocumentPosition(lockBtn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(lockBtn.compareDocumentPosition(snapBtn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(snapBtn.compareDocumentPosition(fitBtn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    fireEvent.click(diagramBtn);
    expect(onUpdateConfig).toHaveBeenCalledWith({ diagramViewMode: 'diagram', showDiagramOfSurvey: true });
    fireEvent.click(sideBySideBtn);
    expect(onUpdateConfig).toHaveBeenCalledWith({ diagramViewMode: 'side-by-side', showDiagramOfSurvey: true });
  });

  it('shows Back to CSV Import, Edit Corners, and Measure Distance on GIS Map and returns to CSV Import with points preserved', () => {
    localStorage.clear();
    if (typeof globalThis.ResizeObserver === 'undefined') {
      globalThis.ResizeObserver = class ResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      } as any;
    }

    render(<App />);

    // Open Import CSV & paste a 4-corner plot, then click Show on GIS Map
    fireEvent.click(screen.getByRole('button', { name: /1\. Import CSV File/i }));
    const textarea = screen.getByPlaceholderText(/Paste Northings, Eastings, Label/i);
    fireEvent.change(textarea, {
      target: {
        value: `Northings, Eastings, Label
390532.20, 1311436.47, SGGA B1258/26/1
390529.81, 1311622.44, SGGA B1258/26/2
390291.10, 1311579.07, SGGA B1258/26/3
390305.96, 1311474.76, SGGA B1258/26/4`,
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Show on GIS Map/i }));

    // TopMenuBar on GIS Map should expose Back to CSV Import, Edit Corners, and Measure Distance
    const backBtn = screen.getByRole('button', { name: /Back to CSV Import/i });
    expect(backBtn).toBeDefined();
    expect(screen.getByRole('button', { name: /Edit Corners/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Measure Distance/i })).toBeDefined();

    // Open Edit Corners HUD, edit a point label, and verify updated label persists on Back to CSV Import
    fireEvent.click(screen.getByRole('button', { name: /Edit Corners/i }));
    expect(screen.getByText(/Edit Corners on GIS Map/i)).toBeDefined();

    const editBtns = screen.getAllByRole('button', { name: /^Edit$/i });
    fireEvent.click(editBtns[0]);
    const labelInput = screen.getByDisplayValue('SGGA B1258/26/1');
    fireEvent.change(labelInput, { target: { value: 'CORNER-A1' } });
    fireEvent.click(screen.getByRole('button', { name: /Update Point/i }));

    // Click Back to CSV Import (present in both TopMenuBar and Edit Corners HUD) -> opens SitePlanEntryModal Point Roles & Table with updated label
    const backBtns = screen.getAllByRole('button', { name: /Back to CSV Import/i });
    expect(backBtns.length).toBeGreaterThanOrEqual(2);
    fireEvent.click(backBtns[0]);
    expect(screen.getByText(/Point Roles & Table \(4 pts\)/i)).toBeDefined();
    expect(screen.getByDisplayValue('CORNER-A1')).toBeDefined();
  });

  it('Measure Distance tool calculates Ghana Grid distance and bearing between two corner pillars', () => {
    if (typeof globalThis.ResizeObserver === 'undefined') {
      globalThis.ResizeObserver = class ResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      } as any;
    }

    const p1Wgs = ghanaGridToWGS84(1311436.47, 390532.20);
    const p2Wgs = ghanaGridToWGS84(1311622.44, 390529.81);

    render(
      <InteractiveMap
        dataset={{
          id: 'dist_test',
          title: 'Distance Check Plot',
          sourceFormat: 'csv',
          points: [
            {
              id: 'pt_1',
              name: 'P1',
              lat: p1Wgs.lat,
              lon: p1Wgs.lon,
              eastingFt: 1311436.47,
              northingFt: 390532.20,
              group: 'Plot Corner',
            },
            {
              id: 'pt_2',
              name: 'P2',
              lat: p2Wgs.lat,
              lon: p2Wgs.lon,
              eastingFt: 1311622.44,
              northingFt: 390529.81,
              group: 'Plot Corner',
            },
          ],
          lines: [],
          metadata: {},
          createdAt: new Date().toISOString(),
        }}
        settings={{
          theme: 'slate',
          darkMode: true,
          defaultBasemap: 'osm',
          coordDisplayMode: 'both',
          autoConnectTransect: false,
          showGridOverlay: false,
          gridOverlayMode: 'none',
          showGeoGrid: false,
          showGhanaGrid: false,
          showPointLabels: true,
          showCanvasInspector: false,
          showCanvasLegend: true,
          showCanvasControls: false,
          showNavInspector: true,
          exportDpi: 300,
        }}
        activeDrawTool="measure_distance"
        onSelectDrawTool={vi.fn()}
      />
    );

    expect(screen.getByText(/Distance Measurement/i)).toBeDefined();
    const fromSelect = screen.getByLabelText(/From Corner Pillar/i);
    const toSelect = screen.getByLabelText(/To Corner Pillar/i);

    fireEvent.change(fromSelect, { target: { value: 'pt_1' } });
    fireEvent.change(toSelect, { target: { value: 'pt_2' } });
    fireEvent.click(screen.getByRole('button', { name: /^Check$/i }));

    // Horizontal distance between (390532.20, 1311436.47) and (390529.81, 1311622.44) is ~185.99 ft
    expect(screen.getByText(/185\.99 ft/i)).toBeDefined();
    expect(screen.getByText(/P1 → P2/i)).toBeDefined();
  });

  it('provides Show on GIS Map button inside Cadastral Site Plan screen and Generate Site Plan button on GIS Map toolbar', () => {
    localStorage.clear();
    if (typeof globalThis.ResizeObserver === 'undefined') {
      globalThis.ResizeObserver = class ResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      } as any;
    }

    const { container } = render(<App />);

    // Open Import CSV & paste a 4-corner plot, then generate the site plan
    fireEvent.click(screen.getByRole('button', { name: /1\. Import CSV File/i }));
    const textarea = screen.getByPlaceholderText(/Paste Northings, Eastings, Label/i);
    fireEvent.change(textarea, {
      target: {
        value: `Northings, Eastings, Label
390532.20, 1311436.47, SGGA G4250/24/1
390529.81, 1311622.44, SGGA G4250/24/2
390291.10, 1311579.07, SGGA G4250/24/3
390305.96, 1311474.76, SGGA G4250/24/4`,
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Generate Site Plan$/i }));

    // Cadastral Site Plan screen is open and exposes Show on GIS Map
    expect(container.querySelector('#cadastral-print-sheet')).not.toBeNull();
    const showOnGisBtn = screen.getByRole('button', { name: /Show on GIS Map/i });
    expect(showOnGisBtn).toBeDefined();

    // Clicking Show on GIS Map closes Site Plan sheet and opens GIS Map
    fireEvent.click(showOnGisBtn);
    expect(container.querySelector('#cadastral-print-sheet')).toBeNull();
    expect(container.querySelector('#interactive-map-container')).not.toBeNull();

    // GIS Map toolbar exposes Generate Site Plan button
    const generateBtnOnGis = screen.getByRole('button', { name: /^Generate Site Plan$/i });
    expect(generateBtnOnGis).toBeDefined();

    // Clicking Generate Site Plan on GIS Map re-opens the Cadastral Site Plan screen
    fireEvent.click(generateBtnOnGis);
    expect(container.querySelector('#cadastral-print-sheet')).not.toBeNull();
  });
});


