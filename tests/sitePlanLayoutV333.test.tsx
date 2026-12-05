// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import {
  CadastralPlanConfig,
  DEFAULT_LAYOUT_LENGTH_FT,
  DEFAULT_LAYOUT_WIDTH_FT,
  DEFAULT_GRID_TEXT_HEIGHT,
  DEFAULT_CORNER_TEXT_HEIGHT,
} from '../src/utils/cadastralPlan';
import { buildCadastralPlanDxfBuilder, exportCadastralPlanToDXF } from '../src/utils/cadastralDxf';
import { CadastralMapCanvas } from '../src/components/cadastral/CadastralMapCanvas';
import { CadastralPlanForms } from '../src/components/cadastral/CadastralPlanForms';

describe('Version 3.3.3 - Site Plan Layout Dimensions & Drafting Text Heights', () => {
  afterEach(() => {
    cleanup();
  });
  const sampleConfig: CadastralPlanConfig = {
    title: 'PLAN OF LAND',
    clientNames: 'KOFI MENSAH',
    legendDescription: 'Shewn Edged Pink',
    scaleText: 'Scale 1 : 2500',
    scaleRatio: 2500,
    paperSize: 'A4',
    orientation: 'portrait',
    locality: 'NEW NINGO',
    district: 'Ni.P.D.A.',
    region: 'GREATER ACCRA',
    regionalSurveyorCode: 'GAR',
    surveyorName: 'DANIEL BROWN',
    surveyorType: 'Licensed Surveyor',
    surveyorLicenseNo: 'No. 334',
    surveyorAddress: 'P.O. BOX CT 9416',
    surveyDate: '24-04-2026',
    regionalSurveyorOffice: 'GREATER ACCRA',
    directorOfSurveysDate: '25-MAY-2026',
    directorOfSurveysName: 'KWAME ASAMOAH',
    referenceMeridian: 'Meridian 1° West.',
    colorEdge: '#ec4899',
    eastingMin: 1311000,
    eastingMax: 1312000,
    northingMin: 390000,
    northingMax: 391000,
    gridInterval: 1000,
    showGridLines: true,
    showGridValues: true,
    layoutLengthFt: DEFAULT_LAYOUT_LENGTH_FT,
    layoutWidthFt: DEFAULT_LAYOUT_WIDTH_FT,
    gridTextHeight: DEFAULT_GRID_TEXT_HEIGHT,
    cornerTextHeight: DEFAULT_CORNER_TEXT_HEIGHT,
    beacons: [
      { id: 'b1', name: 'SGGA B1258/26/1', lat: 5.6, lon: -0.18, eastingFt: 1311436.47, northingFt: 390532.2 },
      { id: 'b2', name: 'SGGA B1258/26/2', lat: 5.601, lon: -0.18, eastingFt: 1311622.44, northingFt: 390529.81 },
      { id: 'b3', name: 'SGGA B1258/26/3', lat: 5.6, lon: -0.181, eastingFt: 1311579.07, northingFt: 390291.1 },
      { id: 'b4', name: 'SGGA B1258/26/4', lat: 5.599, lon: -0.181, eastingFt: 1311474.76, northingFt: 390305.96 },
    ],
  };

  it('1. Verifies A4 base layout constants: layout length 2253 ft, width 1534 ft, grid text height 20, corner text height 10', () => {
    expect(DEFAULT_LAYOUT_LENGTH_FT).toBe(2253);
    expect(DEFAULT_LAYOUT_WIDTH_FT).toBe(1534);
    expect(DEFAULT_GRID_TEXT_HEIGHT).toBe(20);
    expect(DEFAULT_CORNER_TEXT_HEIGHT).toBe(10);
  });

  it('2. Verifies DXF export generates outer layout border with 1534 ft width and 2253 ft length/height and no dimension or Not Drawn To Scale text', () => {
    const { builder } = buildCadastralPlanDxfBuilder(sampleConfig);
    const borderLines = builder.structured.filter((item) => item.kind === 'line' && item.layer === 'SHEET_BORDER');
    expect(borderLines.length).toBeGreaterThan(0);

    // Verify outer border lines with 1534 ft width and 2253 ft height
    const widthLine = borderLines.find(
      (l) => l.kind === 'line' && Math.round(Math.abs(l.x2 - l.x1)) === 1534
    );
    expect(widthLine).toBeDefined();

    const heightLine = borderLines.find(
      (l) => l.kind === 'line' && Math.round(Math.abs(l.y2 - l.y1)) === 2253
    );
    expect(heightLine).toBeDefined();

    // Verify dimension text annotations (1534, 2253, Not Drawn To Scale) are NOT present in DXF
    const borderTexts = builder.structured.filter((item) => item.kind === 'text' && item.layer === 'SHEET_BORDER');
    expect(borderTexts.some((t) => t.kind === 'text' && t.text === '1534')).toBe(false);
    expect(borderTexts.some((t) => t.kind === 'text' && t.text === '2253')).toBe(false);
    expect(borderTexts.some((t) => t.kind === 'text' && t.text === 'Not Drawn To Scale')).toBe(false);
  });

  it('3. Verifies DXF export sets grid coordinate text height to 20 and corner beacon labels to 10 by default', () => {
    const { builder } = buildCadastralPlanDxfBuilder(sampleConfig);
    // Find Grid Labels
    const gridLabel = builder.structured.find((item) => item.kind === 'text' && item.layer === 'GRID_LABELS');
    expect(gridLabel).toBeDefined();
    if (gridLabel && gridLabel.kind === 'text') {
      expect(gridLabel.height).toBe(20);
    }

    // Find Beacon Labels
    const beaconLabel = builder.structured.find((item) => item.kind === 'text' && item.layer === 'BEACON_LABELS');
    expect(beaconLabel).toBeDefined();
    if (beaconLabel && beaconLabel.kind === 'text') {
      expect(beaconLabel.height).toBe(10);
    }
  });

  it('4. Verifies DXF export keeps plan data table within two grid lines (1000 ft) with plot below', () => {
    const { builder } = buildCadastralPlanDxfBuilder(sampleConfig);
    const tableLines = builder.structured.filter((item) => item.kind === 'line' && item.layer === 'SCHEDULE_TABLE');
    expect(tableLines.length).toBeGreaterThan(0);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    tableLines.forEach((l) => {
      if (l.kind === 'line') {
        minX = Math.min(minX, l.x1, l.x2);
        maxX = Math.max(maxX, l.x1, l.x2);
        minY = Math.min(minY, l.y1, l.y2);
        maxY = Math.max(maxY, l.y1, l.y2);
      }
    });

    const tableW = maxX - minX;
    // Table width must fit cleanly within the 1,000 ft grid lines span
    expect(tableW).toBeLessThanOrEqual(1000);
    expect(tableW).toBeGreaterThanOrEqual(400);

    // Table top should be above northingMin (upper portion of grid lines)
    expect(maxY).toBeGreaterThanOrEqual(390000);

    // The beacons/plot coordinates are below the table top
    sampleConfig.beacons.forEach((b) => {
      expect(b.northingFt).toBeLessThan(maxY);
    });
  });

  it('5. Verifies CadastralPlanForms provides settings options to adjust layout length, width, and text heights', () => {
    const onUpdateConfig = vi.fn();
    render(
      <CadastralPlanForms
        activeTab="settings"
        config={sampleConfig}
        onUpdateConfig={onUpdateConfig}
        onAutoCenterGrid={vi.fn()}
        onAddTableColumn={vi.fn()}
        onRemoveTableColumn={vi.fn()}
        onAddTableRow={vi.fn()}
        onRemoveTableRow={vi.fn()}
      />
    );

    // Verify presence of Site Plan Layout Dimensions & Text Heights card
    expect(screen.getByText(/Site Plan Layout Dimensions & Text Heights/i)).toBeDefined();
    expect(screen.getByText(/Layout Length/i)).toBeDefined();
    expect(screen.getByText(/Layout Width/i)).toBeDefined();
    expect(screen.getByText(/Grid Text Height/i)).toBeDefined();
    expect(screen.getByText(/Plot Corner Labels Text Height/i)).toBeDefined();

    // Click 2,591 ft (1.15x A4) preset for length
    const preset2591 = screen.getByRole('button', { name: /2,591 ft/i });
    fireEvent.click(preset2591);
    expect(onUpdateConfig).toHaveBeenCalledWith(expect.objectContaining({ layoutLengthFt: 2591 }));

    // Click 1,764 ft (1.15x A4) preset for width
    const preset1764 = screen.getByRole('button', { name: /1,764 ft/i });
    fireEvent.click(preset1764);
    expect(onUpdateConfig).toHaveBeenCalledWith(expect.objectContaining({ layoutWidthFt: 1764 }));
  });

  it('6. Verifies double-clicking grid text on canvas opens text height editor and updates gridTextHeight', () => {
    const onUpdateConfig = vi.fn();
    render(
      <CadastralMapCanvas
        config={sampleConfig}
        showEditHints={true}
        onUpdateConfig={onUpdateConfig}
        onRenameBeacon={vi.fn()}
        editingBeaconId={null}
        setEditingBeaconId={vi.fn()}
        draggingBeaconId={null}
        onLabelMouseDown={vi.fn()}
        inquiryMode="none"
        clickedInquiryPoints={[]}
        onCanvasClick={vi.fn()}
        onBeaconClick={vi.fn()}
      />
    );

    // Find grid text (e.g. 1311000 E / 1311000)
    const gridElements = screen.getAllByText(/1311000/);
    expect(gridElements.length).toBeGreaterThan(0);

    // Double click the first grid label group
    const parentGroup = gridElements[0].closest('g');
    expect(parentGroup).toBeDefined();
    if (parentGroup) {
      fireEvent.doubleClick(parentGroup);
    }

    // Modal dialog should open
    expect(screen.getByTestId('text-height-modal-container')).toBeDefined();
    expect(screen.getByText('Grid Coordinate Text Settings')).toBeDefined();

    // Select preset 24 and apply
    const preset24 = screen.getByRole('button', { name: /^24$/ });
    fireEvent.click(preset24);

    const applyButton = screen.getByRole('button', { name: /Apply Changes/i });
    fireEvent.click(applyButton);

    expect(onUpdateConfig).toHaveBeenCalledWith(expect.objectContaining({ gridTextHeight: 24 }));
  });

  it('7. Verifies double-clicking plot corner label on canvas opens corner text height editor and updates cornerTextHeight', () => {
    const onUpdateConfig = vi.fn();
    const onRenameBeacon = vi.fn();
    render(
      <CadastralMapCanvas
        config={sampleConfig}
        showEditHints={true}
        onUpdateConfig={onUpdateConfig}
        onRenameBeacon={onRenameBeacon}
        editingBeaconId={null}
        setEditingBeaconId={vi.fn()}
        draggingBeaconId={null}
        onLabelMouseDown={vi.fn()}
        inquiryMode="none"
        clickedInquiryPoints={[]}
        onCanvasClick={vi.fn()}
        onBeaconClick={vi.fn()}
      />
    );

    // Find corner beacon label group for b1
    const beaconGroup = screen.getByTestId('beacon-label-group-b1');
    expect(beaconGroup).toBeDefined();
    fireEvent.doubleClick(beaconGroup);

    // Modal dialog should open for corner label
    expect(screen.getByTestId('text-height-modal-container')).toBeDefined();
    expect(screen.getByText('Plot Corner Label Settings')).toBeDefined();

    // Select preset 12 and apply
    const preset12 = screen.getByRole('button', { name: /^12$/ });
    fireEvent.click(preset12);

    const applyButton = screen.getByRole('button', { name: /Apply Changes/i });
    fireEvent.click(applyButton);

    expect(onUpdateConfig).toHaveBeenCalledWith(expect.objectContaining({ cornerTextHeight: 12 }));
  });

  it('8. Verifies control stations are excluded from DXF export by default and included only when toggle is selected', () => {
    const configWithControl: CadastralPlanConfig = {
      ...sampleConfig,
      controlPoint: {
        id: 'cp_1',
        name: 'SGS 5001/A',
        eastingFt: 1310000,
        northingFt: 389000,
      },
      tieLines: [
        {
          id: 'tl_1',
          beaconFrom: 'SGS 5001/A',
          beaconTo: 'SGGA B1258/26/1',
          northingX: 389000,
          eastingY: 1310000,
          bearingDeg: 35,
          bearingMin: 12,
          distanceFt: 2150.45,
        },
      ],
      showDiagramOfSurvey: true,
    };

    // By default: includeControlPoints is false
    const defaultDxf = buildCadastralPlanDxfBuilder(configWithControl);
    const defaultEntities = defaultDxf.builder.structured;
    
    // Control point name and tie layer should NOT be present
    expect(defaultEntities.some((e) => e.kind === 'text' && e.text === 'SGS 5001/A')).toBe(false);
    expect(defaultEntities.some((e) => e.layer === 'TIE_LINES')).toBe(false);
    expect(defaultEntities.some((e) => e.layer === 'DIAGRAM_OF_SURVEY')).toBe(false);

    // When includeControlPoints is explicitly toggled true
    const withControlDxf = buildCadastralPlanDxfBuilder(configWithControl, undefined, undefined, {
      includeControlPoints: true,
    });
    const withControlEntities = withControlDxf.builder.structured;

    // Control point name and tie lines / diagram rays should now be present
    expect(withControlEntities.some((e) => e.kind === 'text' && e.text === 'SGS 5001/A')).toBe(true);
    expect(withControlEntities.some((e) => e.layer === 'TIE_LINES' || e.layer === 'DIAGRAM_OF_SURVEY')).toBe(true);
  });
});
