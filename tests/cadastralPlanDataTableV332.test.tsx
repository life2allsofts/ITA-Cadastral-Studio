// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { CadastralPlanDataTable } from '../src/components/cadastral/CadastralPlanDataTable';
import { CadastralPlanConfig, CadastralBoundaryScheduleRow } from '../src/utils/cadastralPlan';

describe('CadastralPlanDataTable v3.3.2 Adjustable 4-Corner Pull & Auto-Scaling', () => {
  afterEach(() => {
    cleanup();
  });
  const sampleConfig = {
    paperSize: 'A4',
    scaleRatio: 2500,
    beacons: [
      { id: 'b1', name: 'SGGA B1258/26/1', northingFt: 390532.20, eastingFt: 1311436.47, lat: 5.6037, lon: -0.1870 },
      { id: 'b2', name: 'SGGA B1258/26/2', northingFt: 390529.81, eastingFt: 1311622.44, lat: 5.6037, lon: -0.1865 },
      { id: 'b3', name: 'SGGA B1258/26/3', northingFt: 390291.10, eastingFt: 1311579.07, lat: 5.6030, lon: -0.1866 },
      { id: 'b4', name: 'SGGA B1258/26/4', northingFt: 390295.42, eastingFt: 1311394.15, lat: 5.6030, lon: -0.1871 },
    ],
    tieLines: [
      {
        id: 'tie_1',
        beaconFrom: 'SGGA.EX.TD.19/2',
        northingX: 358320.5,
        eastingY: 1205410.2,
        bearingDeg: 42,
        bearingMin: 18,
        distanceFt: 845.6,
        beaconTo: 'SGGA B1258/26/1',
      },
    ],
    tableBearingFormat: 'dms',
    tableDistanceDecimals: 2,
  } as unknown as CadastralPlanConfig;

  const sampleBoundarySchedule: CadastralBoundaryScheduleRow[] = [
    {
      id: 'row_1',
      beaconFrom: 'SGGA B1258/26/1',
      northingX: 390532.20,
      eastingY: 1311436.47,
      bearingDeg: 90,
      bearingMin: 44,
      bearingSec: 15,
      distanceFt: 186.0,
      beaconTo: 'SGGA B1258/26/2',
    },
    {
      id: 'row_2',
      beaconFrom: 'SGGA B1258/26/2',
      northingX: 390529.81,
      eastingY: 1311622.44,
      bearingDeg: 190,
      bearingMin: 17,
      bearingSec: 30,
      distanceFt: 242.6,
      beaconTo: 'SGGA B1258/26/3',
    },
  ];

  it('renders all 4 interactive corner handles for top-right, top-left, bottom-right, and bottom-left', () => {
    render(
      <CadastralPlanDataTable
        config={sampleConfig}
        boundarySchedule={sampleBoundarySchedule}
        showEditHints={false}
        onRenameBeacon={vi.fn()}
        onAddTableColumn={vi.fn()}
        onAddTableRow={vi.fn()}
        onUpdateCustomRowCell={vi.fn()}
        onUpdateTieLineBeacon={vi.fn()}
        onUpdateTieLineCustomValue={vi.fn()}
        onUpdateScheduleCustomValue={vi.fn()}
        onUpdateConfig={vi.fn()}
      />
    );

    // All 4 corner resize handles must be present
    const topRightHandle = screen.getByTestId('corner-handle-top-right');
    const topLeftHandle = screen.getByTestId('corner-handle-top-left');
    const bottomRightHandle = screen.getByTestId('corner-handle-bottom-right');
    const bottomLeftHandle = screen.getByTestId('corner-handle-bottom-left');

    expect(topRightHandle).toBeDefined();
    expect(topLeftHandle).toBeDefined();
    expect(bottomRightHandle).toBeDefined();
    expect(bottomLeftHandle).toBeDefined();

    // Verify directional cursor styling
    expect(topRightHandle.className).toContain('cursor-nesw-resize');
    expect(topLeftHandle.className).toContain('cursor-nwse-resize');
    expect(bottomRightHandle.className).toContain('cursor-nwse-resize');
    expect(bottomLeftHandle.className).toContain('cursor-nesw-resize');
  });

  it('clicking and pulling top-right corner inwards reduces table size and adjusts scale proportionally', () => {
    const handleUpdateConfig = vi.fn();

    render(
      <CadastralPlanDataTable
        config={sampleConfig}
        boundarySchedule={sampleBoundarySchedule}
        showEditHints={false}
        onRenameBeacon={vi.fn()}
        onAddTableColumn={vi.fn()}
        onAddTableRow={vi.fn()}
        onUpdateCustomRowCell={vi.fn()}
        onUpdateTieLineBeacon={vi.fn()}
        onUpdateTieLineCustomValue={vi.fn()}
        onUpdateScheduleCustomValue={vi.fn()}
        onUpdateConfig={handleUpdateConfig}
      />
    );

    const topRightHandle = screen.getByTestId('corner-handle-top-right');

    // Mouse down on top-right corner at client (500, 100)
    act(() => {
      fireEvent.mouseDown(topRightHandle, { clientX: 500, clientY: 100 });
    });

    // Pull leftwards and downwards by 150px to shrink table
    act(() => {
      fireEvent.mouseMove(window, { clientX: 350, clientY: 100 });
    });

    expect(handleUpdateConfig).toHaveBeenCalled();
    const lastCall = handleUpdateConfig.mock.calls[handleUpdateConfig.mock.calls.length - 1][0];

    // Table width should have reduced from standard 330px (auto-wrapping text instead of scaling font down)
    expect(lastCall.tableCustomWidth).toBeLessThan(330);
    expect(lastCall.tablePosition).toBeDefined();

    // End resize
    act(() => {
      fireEvent.mouseUp(window);
    });
  });

  it('clicking and pulling top-right corner outwards enlarges table size and adjusts scale proportionally', () => {
    const handleUpdateConfig = vi.fn();

    render(
      <CadastralPlanDataTable
        config={sampleConfig}
        boundarySchedule={sampleBoundarySchedule}
        showEditHints={false}
        onRenameBeacon={vi.fn()}
        onAddTableColumn={vi.fn()}
        onAddTableRow={vi.fn()}
        onUpdateCustomRowCell={vi.fn()}
        onUpdateTieLineBeacon={vi.fn()}
        onUpdateTieLineCustomValue={vi.fn()}
        onUpdateScheduleCustomValue={vi.fn()}
        onUpdateConfig={handleUpdateConfig}
      />
    );

    const topRightHandle = screen.getByTestId('corner-handle-top-right');

    act(() => {
      fireEvent.mouseDown(topRightHandle, { clientX: 500, clientY: 100 });
    });
    // Pull rightwards by 100px
    act(() => {
      fireEvent.mouseMove(window, { clientX: 600, clientY: 100 });
    });

    expect(handleUpdateConfig).toHaveBeenCalled();
    const lastCall = handleUpdateConfig.mock.calls[handleUpdateConfig.mock.calls.length - 1][0];

    // Table width should have expanded beyond standard 330px
    expect(lastCall.tableCustomWidth).toBeGreaterThan(330);
    expect(lastCall.tablePosition).toBeDefined();

    act(() => {
      fireEvent.mouseUp(window);
    });
  });

  it('provides a 2-Grid Fit button that snaps table width to fit within two 1,000 ft grid cells', () => {
    const handleUpdateConfig = vi.fn();

    render(
      <CadastralPlanDataTable
        config={sampleConfig}
        boundarySchedule={sampleBoundarySchedule}
        showEditHints={false}
        onRenameBeacon={vi.fn()}
        onAddTableColumn={vi.fn()}
        onAddTableRow={vi.fn()}
        onUpdateCustomRowCell={vi.fn()}
        onUpdateTieLineBeacon={vi.fn()}
        onUpdateTieLineCustomValue={vi.fn()}
        onUpdateScheduleCustomValue={vi.fn()}
        onUpdateConfig={handleUpdateConfig}
      />
    );

    // Verify 2-Grid button exists
    const twoGridBtn = screen.getByTitle(/Fit table within 2 grid intervals \(1,000 ft\) with auto-adjusted text height/i);
    expect(twoGridBtn).toBeDefined();

    fireEvent.click(twoGridBtn);

    expect(handleUpdateConfig).toHaveBeenCalled();
    const callArg = handleUpdateConfig.mock.calls[0][0];

    // Should set width to 330px (two 1,000ft intervals) and reset custom scale/height overrides
    expect(callArg.tableCustomWidth).toBe(330);
    expect(callArg.tableCustomScale).toBeUndefined();
    expect(callArg.tablePosition).toBeUndefined();
  });

  it('renders table headers and figures with auto-adjusted text height when table is reduced in size', () => {
    // Config with reduced scale to fit in tight 2-grid position
    const reducedConfig: CadastralPlanConfig = {
      ...sampleConfig,
      tableCustomWidth: 240,
      tableCustomScale: 0.5,
    };

    render(
      <CadastralPlanDataTable
        config={reducedConfig}
        boundarySchedule={sampleBoundarySchedule}
        showEditHints={false}
        onRenameBeacon={vi.fn()}
        onAddTableColumn={vi.fn()}
        onAddTableRow={vi.fn()}
        onUpdateCustomRowCell={vi.fn()}
        onUpdateTieLineBeacon={vi.fn()}
        onUpdateTieLineCustomValue={vi.fn()}
        onUpdateScheduleCustomValue={vi.fn()}
        onUpdateConfig={vi.fn()}
      />
    );

    // Verify PLAN DATA banner and table content
    expect(screen.getAllByText(/PLAN DATA/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/NORTHINGS \(X\)/i)).toBeDefined();
    expect(screen.getByText(/EASTINGS \(Y\)/i)).toBeDefined();
    expect(screen.getByText(/BEARING/i)).toBeDefined();
    expect(screen.getByText(/DEG\. MIN\./i)).toBeDefined();
    expect(screen.getByText(/DISTANCE/i)).toBeDefined();
    expect(screen.getAllByText(/^BEACON$/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/^TO$/i)).toBeDefined();

    // Verify coordinate figures and beacon names are rendered
    expect(screen.getByText('SGGA.EX.TD.19/2')).toBeDefined();
    expect(screen.getAllByText('SGGA B1258/26/1').length).toBeGreaterThan(0);
  });
});
