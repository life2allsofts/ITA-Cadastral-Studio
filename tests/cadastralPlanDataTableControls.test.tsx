// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { CadastralPlanDataTable } from '../src/components/cadastral/CadastralPlanDataTable';
import { CadastralPlanConfig, CadastralBoundaryScheduleRow } from '../src/utils/cadastralPlan';
import { ensureAcadClassNamesNormalized } from '../src/utils/autocadDxfSerializer';
import { exportCadastralPlanToDXF, exportCadastralPlanToDWGBuffer } from '../src/utils/cadastralDxf';
import { DxfClassMap, Layout } from '@node-projects/acad-ts';

describe('CadastralPlanDataTable UX, Wrapping, Selection & CAD Normalization', () => {
  afterEach(() => {
    cleanup();
  });

  const sampleConfig = {
    paperSize: 'A4',
    scaleRatio: 2500,
    locality: 'BORTIANOR',
    district: 'GA SOUTH MUNICIPAL',
    region: 'GREATER ACCRA REGION',
    title: 'PLAN OF LAND',
    clientNames: 'TEST CLIENT',
    surveyorName: 'TEST SURVEYOR',
    surveyorLicenseNo: 'No. 334',
    gridInterval: 1000,
    eastingMin: 1311000,
    eastingMax: 1312000,
    northingMin: 390000,
    northingMax: 391000,
    beacons: [
      { id: 'b1', name: 'SGGA B1258/26/1', northingFt: 390532.2, eastingFt: 1311436.47, lat: 5.6037, lon: -0.187 },
      { id: 'b2', name: 'SGGA B1258/26/2', northingFt: 390529.81, eastingFt: 1311622.44, lat: 5.6037, lon: -0.1865 },
      { id: 'b3', name: 'SGGA B1258/26/3', northingFt: 390291.1, eastingFt: 1311579.07, lat: 5.603, lon: -0.1866 },
      { id: 'b4', name: 'SGGA B1258/26/4', northingFt: 390295.42, eastingFt: 1311394.15, lat: 5.603, lon: -0.1871 },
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
      northingX: 390532.2,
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

  it('shows NO blue/cyan edge marks by default, hides handles until hovered/selected, and excludes .no-print from PNG filter', () => {
    const { container } = render(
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

    const tableBox = container.querySelector('[data-plan-data-table="true"]') as HTMLElement;
    expect(tableBox).toBeTruthy();
    expect(tableBox.className).toContain('border-black');
    expect(tableBox.className).not.toContain('border-cyan');
    expect(tableBox.className).not.toContain('border-blue');

    // Resize handles wrapper must start opacity-0 and carry no-print, with no bg-cyan-500 handles
    const topRightHandle = screen.getByTestId('corner-handle-top-right');
    expect(topRightHandle.className).not.toContain('bg-cyan-500');
    const handlesWrapper = topRightHandle.parentElement as HTMLElement;
    expect(handlesWrapper.className).toContain('no-print');
    expect(handlesWrapper.className).toContain('opacity-0');

    // PNG export filter omits .no-print elements (handles & top toolbar) while keeping printable table
    const pngFilter = (node: Node) => !(node instanceof Element && node.classList?.contains('no-print'));
    expect(pngFilter(tableBox)).toBe(true);
    expect(pngFilter(handlesWrapper)).toBe(false);
    const printableTable = tableBox.querySelector('table') as HTMLElement;
    expect(pngFilter(printableTable)).toBe(true);

    // Selecting table shows handles; clicking outside clears selection back to opacity-0
    act(() => {
      fireEvent.mouseDown(tableBox);
    });
    expect(handlesWrapper.className).toContain('opacity-100');

    act(() => {
      fireEvent.mouseDown(document.body);
    });
    expect(handlesWrapper.className).toContain('opacity-0');
  });

  it('enables fixed table layout and auto-wrapping on headers, cells, and InlineText spans', () => {
    const { container } = render(
      <CadastralPlanDataTable
        config={{ ...sampleConfig, tableCustomWidth: 220 }}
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

    const table = container.querySelector('table') as HTMLTableElement;
    expect(table.style.tableLayout).toBe('fixed');
    expect(table.className).toContain('whitespace-normal');
    expect(table.className).toContain('break-words');

    const cells = Array.from(table.querySelectorAll('th, td'));
    expect(cells.length).toBeGreaterThan(10);
    for (const cell of cells) {
      expect(cell.className).toContain('whitespace-normal');
      expect(cell.className).toContain('break-words');
      expect(cell.className).not.toContain('whitespace-nowrap');
    }
  });

  it('supports 8-way resizing: left/right width & position, top/bottom height & verticalScale, scaled by previewZoom', () => {
    const handleUpdateConfig = vi.fn();

    render(
      <CadastralPlanDataTable
        config={{ ...sampleConfig, tableCustomWidth: 330, tablePosition: { x: 100, y: 50 } }}
        boundarySchedule={sampleBoundarySchedule}
        showEditHints={false}
        previewZoom={0.5}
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

    // 1. Right edge drag +50 screen px at zoom 0.5 => +100 table px (330 -> 430)
    const rightHandle = screen.getByTestId('edge-handle-right');
    act(() => {
      fireEvent.mouseDown(rightHandle, { clientX: 400, clientY: 120 });
    });
    act(() => {
      fireEvent.mouseMove(window, { clientX: 450, clientY: 120 });
    });
    act(() => {
      fireEvent.mouseUp(window);
    });
    const rightCall = handleUpdateConfig.mock.calls[handleUpdateConfig.mock.calls.length - 1][0];
    expect(rightCall.tableCustomWidth).toBe(430);
    expect(rightCall.tablePosition.x).toBe(100);

    // 2. Left edge drag +30 screen px at zoom 0.5 => +60 dx => shrinks width 330 -> 270 and shifts x 100 -> 160
    const leftHandle = screen.getByTestId('edge-handle-left');
    act(() => {
      fireEvent.mouseDown(leftHandle, { clientX: 100, clientY: 120 });
    });
    act(() => {
      fireEvent.mouseMove(window, { clientX: 130, clientY: 120 });
    });
    act(() => {
      fireEvent.mouseUp(window);
    });
    const leftCall = handleUpdateConfig.mock.calls[handleUpdateConfig.mock.calls.length - 1][0];
    expect(leftCall.tableCustomWidth).toBe(270);
    expect(leftCall.tablePosition.x).toBe(160);

    // 3. Bottom edge drag +40 screen px at zoom 0.5 => +80 dy => increases tableCustomHeight and tableVerticalScale
    const bottomHandle = screen.getByTestId('edge-handle-bottom');
    act(() => {
      fireEvent.mouseDown(bottomHandle, { clientX: 250, clientY: 200 });
    });
    act(() => {
      fireEvent.mouseMove(window, { clientX: 250, clientY: 240 });
    });
    act(() => {
      fireEvent.mouseUp(window);
    });
    const bottomCall = handleUpdateConfig.mock.calls[handleUpdateConfig.mock.calls.length - 1][0];
    expect(bottomCall.tableCustomHeight).toBe(220);
    expect(bottomCall.tableVerticalScale).toBeGreaterThan(1.0);

    // 4. Top edge drag -25 screen px at zoom 0.5 => -50 dy => grows height 140 -> 190 and shifts y 50 -> 0
    const topHandle = screen.getByTestId('edge-handle-top');
    act(() => {
      fireEvent.mouseDown(topHandle, { clientX: 250, clientY: 50 });
    });
    act(() => {
      fireEvent.mouseMove(window, { clientX: 250, clientY: 25 });
    });
    act(() => {
      fireEvent.mouseUp(window);
    });
    const topCall = handleUpdateConfig.mock.calls[handleUpdateConfig.mock.calls.length - 1][0];
    expect(topCall.tableCustomHeight).toBe(190);
    expect(topCall.tablePosition.y).toBe(0);
  });

  it('normalizes _Layout subclass names and produces valid DXF & DWG exports even with underscored class lookups', () => {
    ensureAcadClassNamesNormalized();

    expect(() => DxfClassMap.createFromType('_Layout')).not.toThrow();
    expect(() => DxfClassMap.createFromType(Layout.name)).not.toThrow();

    const dxf = exportCadastralPlanToDXF(sampleConfig, undefined, sampleBoundarySchedule);
    expect(dxf).toContain('AC1015');
    expect(dxf).toContain('MTEXT');
    expect(dxf).toContain('PLAN DATA');

    const dwg = exportCadastralPlanToDWGBuffer(sampleConfig, undefined, sampleBoundarySchedule);
    expect(dwg).toBeInstanceOf(Uint8Array);
    expect(dwg.byteLength).toBeGreaterThan(1000);
  });
});
