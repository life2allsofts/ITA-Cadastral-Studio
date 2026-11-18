// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import {
  CadastralPlanConfig,
  DEFAULT_REFERENCE_MERIDIAN,
  computeGridBoundsForPaperAndScale,
  getGridLinesForPaperSize,
  computeTrimmedSegments1D,
} from '../src/utils/cadastralPlan';
import { CadastralMapCanvas } from '../src/components/cadastral/CadastralMapCanvas';
import { CadastralPlanForms } from '../src/components/cadastral/CadastralPlanForms';
import { CadExportModal } from '../src/components/cadastral/CadExportModal';
import { buildCadastralPlanDxfBuilder } from '../src/utils/cadastralDxf';

describe('Lands Commission Grid Centralization, Border-Trimmed Style & North Arrow Meridian', () => {
  afterEach(() => {
    cleanup();
  });

  // Exact Bortianor-like plot from the reference plan (spans across E=902104..902201, N=218616..218817)
  const photoBeacons = [
    { id: 'p1', name: 'SGGA.B1/26/1', northingFt: 218817.695, eastingFt: 902104.704, lat: 5.54, lon: -0.31 },
    { id: 'p2', name: 'SGGA.B1/26/2', northingFt: 218815.1, eastingFt: 902201.63, lat: 5.54, lon: -0.309 },
    { id: 'p3', name: 'SGGA.B1/26/3', northingFt: 218616.318, eastingFt: 902198.4, lat: 5.539, lon: -0.309 },
    { id: 'p4', name: 'SGGA.B1/26/4', northingFt: 218619.2, eastingFt: 902106.1, lat: 5.539, lon: -0.31 },
  ];

  const baseConfig: CadastralPlanConfig = {
    title: 'PLAN OF LAND',
    clientNames: 'TEST CLIENT',
    legendDescription: 'Shewn Edged Pink',
    scaleText: 'Scale 1 : 2,500',
    scaleRatio: 2500,
    paperSize: 'A4',
    orientation: 'portrait',
    locality: 'BORTIANOR',
    district: 'GA SOUTH MUNICIPAL',
    region: 'GREATER ACCRA REGION',
    regionalSurveyorCode: 'GAR',
    surveyorName: 'TEST SURVEYOR',
    surveyorType: 'Licensed Surveyor',
    surveyorLicenseNo: 'No. 334',
    surveyorAddress: 'P.O. BOX 1',
    surveyDate: '2026-11-17',
    regionalSurveyorOffice: 'GREATER ACCRA',
    directorOfSurveysDate: '2026-11-17',
    directorOfSurveysName: 'DIRECTOR',
    referenceMeridian: DEFAULT_REFERENCE_MERIDIAN,
    colorEdge: '#ec4899',
    eastingMin: 901500,
    eastingMax: 902500,
    northingMin: 218500,
    northingMax: 219500,
    gridInterval: 1000,
    showGridLines: true,
    showGridValues: true,
    gridLineStyle: 'border_trimmed',
    truncated500FtMode: 'auto',
    beacons: photoBeacons,
  };

  it('snaps centralization bounds to fixed 500 ft multiples instead of 100 ft offsets', () => {
    const bounds = computeGridBoundsForPaperAndScale(photoBeacons, 'A4', 2500, 1000);

    expect(bounds.eastingMin).toBe(901500);
    expect(bounds.eastingMax).toBe(902500);
    expect(bounds.northingMin).toBe(218500);
    expect(bounds.northingMax).toBe(219500);
    expect(bounds.cellsX).toBe(1);
    expect(bounds.cellsY).toBe(1);
    expect(bounds.eastingMin % 500).toBe(0);
    expect(bounds.northingMin % 500).toBe(0);
  });

  it('captures intermediate 1000 ft index grid lines (902000 & 219000) in truncated arrays without changing 1x1 cell layout', () => {
    const grid = getGridLinesForPaperSize(baseConfig);

    expect(grid.eastings).toEqual([901500, 902500]);
    expect(grid.northings).toEqual([218500, 219500]);
    expect(grid.totalCellsX).toBe(1);
    expect(grid.totalCellsY).toBe(1);

    expect(grid.truncatedEastings.map((t) => t.value)).toEqual([902000]);
    expect(grid.truncatedNorthings.map((t) => t.value)).toEqual([219000]);
    expect(grid.truncatedEastings[0].isIndexGrid).toBe(true);
    expect(grid.truncatedNorthings[0].isIndexGrid).toBe(true);
  });

  it('clamps truncated 500 ft index stubs so they NEVER cross a straddling plot', () => {
    // Plot near the bottom-left boundary straddling E=902000 and N=219000
    const straddlingBeacons = [
      { id: 's1', name: 'B1', northingFt: 218995, eastingFt: 901525, lat: 5.54, lon: -0.31 },
      { id: 's2', name: 'B2', northingFt: 219040, eastingFt: 902030, lat: 5.54, lon: -0.31 },
      { id: 's3', name: 'B3', northingFt: 218522, eastingFt: 902025, lat: 5.54, lon: -0.31 },
      { id: 's4', name: 'B4', northingFt: 218520, eastingFt: 901530, lat: 5.54, lon: -0.31 },
    ];
    const plotMinE = Math.min(...straddlingBeacons.map((b) => b.eastingFt));
    const plotMaxE = Math.max(...straddlingBeacons.map((b) => b.eastingFt));
    const plotMinN = Math.min(...straddlingBeacons.map((b) => b.northingFt));
    const plotMaxN = Math.max(...straddlingBeacons.map((b) => b.northingFt));

    const grid = getGridLinesForPaperSize({
      ...baseConfig,
      beacons: straddlingBeacons,
    });

    const truncE = grid.truncatedEastings[0];
    const truncN = grid.truncatedNorthings[0];

    // Check Northing inward stubs from E=901500 and E=902500 stay outside [plotMinE, plotMaxE]
    expect(901500 + truncN.minSideStubFt).toBeLessThanOrEqual(plotMinE);
    expect(902500 - truncN.maxSideStubFt).toBeGreaterThanOrEqual(plotMaxE);

    // Check Easting inward stubs from N=218500 and N=219500 stay outside [plotMinN, plotMaxN]
    expect(218500 + truncE.minSideStubFt).toBeLessThanOrEqual(plotMinN);
    expect(219500 - truncE.maxSideStubFt).toBeGreaterThanOrEqual(plotMaxN);
  });

  it('respects truncated500FtMode off vs always when grid bounds start on 1000 ft multiples', () => {
    const evenGridConfig: CadastralPlanConfig = {
      ...baseConfig,
      eastingMin: 901000,
      eastingMax: 902000,
      northingMin: 218000,
      northingMax: 219000,
      truncated500FtMode: 'auto',
    };

    const autoGrid = getGridLinesForPaperSize(evenGridConfig);
    expect(autoGrid.truncatedEastings).toEqual([]);
    expect(autoGrid.truncatedNorthings).toEqual([]);

    const alwaysGrid = getGridLinesForPaperSize({ ...evenGridConfig, truncated500FtMode: 'always' });
    expect(alwaysGrid.truncatedEastings.map((t) => t.value)).toEqual([901500]);
    expect(alwaysGrid.truncatedNorthings.map((t) => t.value)).toEqual([218500]);

    const offGrid = getGridLinesForPaperSize({ ...baseConfig, truncated500FtMode: 'off' });
    expect(offGrid.truncatedEastings).toEqual([]);
    expect(offGrid.truncatedNorthings).toEqual([]);
  });

  it('splits grid line segments cleanly around coordinate text label gaps via computeTrimmedSegments1D', () => {
    const segs = computeTrimmedSegments1D(0, 500, [
      [40, 80],
      [420, 460],
    ]);
    expect(segs).toEqual([
      [0, 40],
      [80, 420],
      [460, 500],
    ]);

    // Overlapping gaps merge cleanly
    const merged = computeTrimmedSegments1D(0, 100, [
      [20, 50],
      [45, 70],
    ]);
    expect(merged).toEqual([
      [0, 20],
      [70, 100],
    ]);
  });

  it('renders border_trimmed grid lines with E/N labels, truncated stubs, and default Meridian caption in CadastralMapCanvas', () => {
    const { container } = render(
      <CadastralMapCanvas
        config={baseConfig}
        showEditHints={false}
        onUpdateConfig={vi.fn()}
        onRenameBeacon={vi.fn()}
        editingBeaconId={null}
        setEditingBeaconId={vi.fn()}
        draggingBeaconId={null}
        onLabelMouseDown={vi.fn()}
        onNorthArrowMouseDown={vi.fn()}
        sheetFrameBounds={{ widthPx: 746, heightPx: 660 }}
      />
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();

    // Border-trimmed coordinate suffixes (901500 E / 902500 E / 902000 E / 218500 N / 219500 N / 219000 N)
    const textContent = container.textContent || '';
    expect(textContent).toContain('901500 E');
    expect(textContent).toContain('902500 E');
    expect(textContent).toContain('902000 E');
    expect(textContent).toContain('218500 N');
    expect(textContent).toContain('219500 N');
    expect(textContent).toContain('219000 N');

    // Truncated 500 ft index grid groups should exist and not draw a single full-width line across the plot
    const truncE = container.querySelector('[data-testid="truncated-grid-e-902000"]');
    const truncN = container.querySelector('[data-testid="truncated-grid-n-219000"]');
    expect(truncE).toBeTruthy();
    expect(truncN).toBeTruthy();

    // True North Arrow meridian text must match exact 3-line Lands Commission phrasing
    const meridianBlock = screen.getByTestId('north-arrow-meridian-text');
    expect(meridianBlock.textContent).toContain('Bearings referred to');
    expect(meridianBlock.textContent).toContain('Meridian 1° West');
    expect(meridianBlock.textContent).toContain('National Grid');

    // In border_trimmed mode with full grid lines, outer neatline box rect has transparent stroke
    const neatlineRect = container.querySelector('svg rect[stroke="transparent"]');
    expect(neatlineRect).toBeTruthy();
  });

  it('switches canvas cleanly to classic edge_ticks grid style', () => {
    const { container } = render(
      <CadastralMapCanvas
        config={{ ...baseConfig, gridLineStyle: 'edge_ticks' }}
        showEditHints={false}
        onUpdateConfig={vi.fn()}
        onRenameBeacon={vi.fn()}
        editingBeaconId={null}
        setEditingBeaconId={vi.fn()}
        draggingBeaconId={null}
        onLabelMouseDown={vi.fn()}
        onNorthArrowMouseDown={vi.fn()}
      />
    );

    // Classic edge_ticks uses solid black neatline rect and raw numbers without " E" / " N"
    const neatlineRect = container.querySelector('svg rect[stroke="#000000"]');
    expect(neatlineRect).toBeTruthy();
    const textContent = container.textContent || '';
    expect(textContent).toContain('901500');
    expect(textContent).toContain('218500');
    expect(textContent).not.toContain('901500 E');
  });

  it('exports border_trimmed vs edge_ticks grid geometry and Meridian 1° West text in DXF builder', () => {
    const { builder: trimmedBuilder } = buildCadastralPlanDxfBuilder(baseConfig, undefined, undefined, {
      gridLineStyle: 'border_trimmed',
    });
    type TextEntity = Extract<(typeof trimmedBuilder.structured)[number], { kind: 'text' }>;
    const trimmedLabels = trimmedBuilder.structured.filter(
      (e): e is TextEntity => e.layer === 'GRID_LABELS' && e.kind === 'text'
    );
    const trimmedLines = trimmedBuilder.structured.filter((e) => e.layer === 'GRID_LINES' && e.kind === 'line');

    expect(trimmedLabels.some((t) => String(t.text).includes('901500 E'))).toBe(true);
    expect(trimmedLabels.some((t) => String(t.text).includes('902000 E'))).toBe(true);
    expect(trimmedLabels.some((t) => String(t.text).includes('219000 N'))).toBe(true);
    // Border-trimmed mode removes redundant GRID_NEATLINE rectangle
    expect(trimmedBuilder.structured.some((e) => e.layer === 'GRID_NEATLINE')).toBe(false);
    // Vertical 901500 E / 902500 E lines are split around top & bottom labels (more segments than 2 primary lines)
    expect(trimmedLines.length).toBeGreaterThan(6);

    const northTexts = trimmedBuilder.structured
      .filter((e): e is TextEntity => e.layer === 'NORTH_ARROW' && e.kind === 'text')
      .map((e) => String(e.text))
      .join('\n');
    expect(northTexts).toContain('Bearings referred to');
    expect(northTexts).toContain('Meridian 1%%d West');
    expect(northTexts).toContain('National Grid');

    const { builder: edgeBuilder } = buildCadastralPlanDxfBuilder(baseConfig, undefined, undefined, {
      gridLineStyle: 'edge_ticks',
    });
    expect(edgeBuilder.structured.some((e) => e.layer === 'GRID_NEATLINE')).toBe(true);
    const edgeLabels = edgeBuilder.structured.filter(
      (e): e is TextEntity => e.layer === 'GRID_LABELS' && e.kind === 'text'
    );
    expect(edgeLabels.some((t) => t.text === '901,500 E')).toBe(true);
    expect(edgeLabels.some((t) => t.text === '902,000 E')).toBe(true);
  });

  it('exposes Grid Line Style & 500ft Truncated Mode switchers in CadastralPlanForms and CadExportModal', () => {
    const handleUpdate = vi.fn();
    render(
      <CadastralPlanForms
        activeTab="grid"
        config={baseConfig}
        onUpdateConfig={handleUpdate}
        onAutoCenterGrid={vi.fn()}
        onAddTableColumn={vi.fn()}
        onRemoveTableColumn={vi.fn()}
        onAddTableRow={vi.fn()}
        onRemoveTableRow={vi.fn()}
      />
    );

    fireEvent.click(screen.getByTestId('grid-style-edge_ticks'));
    expect(handleUpdate).toHaveBeenCalledWith({ gridLineStyle: 'edge_ticks' });

    fireEvent.click(screen.getByTestId('truncated-mode-always'));
    expect(handleUpdate).toHaveBeenCalledWith({ truncated500FtMode: 'always' });

    cleanup();

    render(
      <CadExportModal
        isOpen={true}
        onClose={vi.fn()}
        config={baseConfig}
        initialFormat="dxf"
      />
    );

    const borderBtn = screen.getByTestId('cad-grid-style-border_trimmed');
    const edgeBtn = screen.getByTestId('cad-grid-style-edge_ticks');
    expect(borderBtn.getAttribute('aria-pressed')).toBe('true');
    expect(edgeBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(edgeBtn);
    expect(edgeBtn.getAttribute('aria-pressed')).toBe('true');
  });
});
