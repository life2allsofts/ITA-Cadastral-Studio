// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { CadExportModal } from '../src/components/cadastral/CadExportModal';
import { CadastralPlanDataTable } from '../src/components/cadastral/CadastralPlanDataTable';
import { CadastralCsvImportModal } from '../src/components/cadastral/CadastralCsvImportModal';
import { CadastralPlanModal } from '../src/components/CadastralPlanModal';
import {
  CadastralPlanConfig,
  generateBoundarySchedule,
  buildControlTieLine,
} from '../src/utils/cadastralPlan';
import { buildCadastralPlanDxfBuilder } from '../src/utils/cadastralDxf';

describe('DXF/DWG Grid Export Defaults & Control Point Row 1 in Plan Data Table', () => {
  afterEach(() => {
    cleanup();
  });

  const sampleBeacons = [
    { id: 'b1', name: 'SGGA B1258/26/1', northingFt: 390532.2, eastingFt: 1311436.47, lat: 5.6037, lon: -0.187 },
    { id: 'b2', name: 'SGGA B1258/26/2', northingFt: 390529.81, eastingFt: 1311622.44, lat: 5.6037, lon: -0.1865 },
    { id: 'b3', name: 'SGGA B1258/26/3', northingFt: 390291.1, eastingFt: 1311579.07, lat: 5.603, lon: -0.1866 },
    { id: 'b4', name: 'SGGA B1258/26/4', northingFt: 390295.42, eastingFt: 1311394.15, lat: 5.603, lon: -0.1871 },
  ];

  const baseConfig = {
    title: 'PLAN OF LAND',
    clientNames: 'TEST CLIENT',
    legendDescription: 'Shewn Edged Pink',
    scaleText: 'Scale 1 : 2500',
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
    referenceMeridian: "Meridian 1° West.\nNational Grid.",
    colorEdge: '#ec4899',
    eastingMin: 1311000,
    eastingMax: 1312000,
    northingMin: 390000,
    northingMax: 391000,
    gridInterval: 1000,
    beacons: sampleBeacons,
  } as CadastralPlanConfig;

  it('selects Ghana Grid Net Lines & Crosshairs and Neatline Grid Coordinate Numbers by default in DXF/DWG Export Modal', () => {
    render(
      <CadExportModal
        isOpen={true}
        onClose={vi.fn()}
        config={baseConfig}
        initialFormat="dxf"
      />
    );

    const gridLinesCheckbox = screen.getByLabelText(/Ghana Grid Net Lines & Crosshairs/i) as HTMLInputElement;
    const gridLabelsCheckbox = screen.getByLabelText(/Neatline Grid Coordinate Numbers/i) as HTMLInputElement;
    const controlPtsCheckbox = screen.getByLabelText(/Control Points & Reference Tie Lines/i) as HTMLInputElement;

    expect(gridLinesCheckbox.checked).toBe(true);
    expect(gridLabelsCheckbox.checked).toBe(true);
    expect(controlPtsCheckbox.checked).toBe(false);

    // Standard Plan (Default) preset keeps grid net lines & neatline coordinate numbers checked
    fireEvent.click(screen.getByText(/Parcel Only/i));
    expect(gridLinesCheckbox.checked).toBe(false);
    expect(gridLabelsCheckbox.checked).toBe(false);

    fireEvent.click(screen.getByText(/Standard Plan \(Default\)/i));
    expect(gridLinesCheckbox.checked).toBe(true);
    expect(gridLabelsCheckbox.checked).toBe(true);
    expect(controlPtsCheckbox.checked).toBe(false);
  });

  it('includes Ghana Grid net lines, crosshairs, and neatline coordinate labels in DXF/DWG builder by default', () => {
    const { builder } = buildCadastralPlanDxfBuilder(baseConfig);
    const entities = builder.structured;

    expect(entities.some((e) => e.layer === 'GRID_LINES' && e.kind === 'line')).toBe(true);
    expect(entities.some((e) => e.layer === 'GRID_LABELS' && e.kind === 'text')).toBe(true);
  });

  it('renders Control Point -> First Corner on Row 1 of Plan Data Table even if tieLines is empty', () => {
    const controlPt = {
      id: 'cp_csv_1',
      name: 'SGS.533',
      northingFt: 389900.0,
      eastingFt: 1310900.0,
      role: 'control' as const,
    };

    const configWithoutExplicitTieLines: CadastralPlanConfig = {
      ...baseConfig,
      controlPoint: controlPt,
      tieLines: [],
    };
    const schedule = generateBoundarySchedule(sampleBeacons);

    const { container } = render(
      <CadastralPlanDataTable
        config={configWithoutExplicitTieLines}
        boundarySchedule={schedule}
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

    const rows = Array.from(container.querySelectorAll('tbody tr'));
    expect(rows.length).toBe(5); // 1 tie row + 4 boundary rows
    const firstRowCells = Array.from(rows[0].querySelectorAll('td')).map((td) => td.textContent?.trim());
    expect(firstRowCells[0]).toBe('SGS.533'); // Control point From
    expect(firstRowCells[1]).toBe('389900.00'); // Control Northing
    expect(firstRowCells[2]).toBe('1310900.00'); // Control Easting
    expect(firstRowCells[5]).toBe('SGGA B1258/26/1'); // First Corner To

    // Second row starts the parcel boundary (First Corner -> Second Corner)
    const secondRowCells = Array.from(rows[1].querySelectorAll('td')).map((td) => td.textContent?.trim());
    expect(secondRowCells[0]).toBe('SGGA B1258/26/1');
    expect(secondRowCells[5]).toBe('SGGA B1258/26/2');
  });

  it('allows selecting a CSV row as Control Point in CadastralCsvImportModal and puts it on Row 1 of Plan Data Table', () => {
    const handleApply = vi.fn();
    render(
      <CadastralCsvImportModal
        isOpen={true}
        onClose={vi.fn()}
        onApplyImport={handleApply}
      />
    );

    const select = screen.getByRole('combobox') as HTMLSelectElement;
    // Select Point #2 (index 1) explicitly as Control Point
    fireEvent.change(select, { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: /Import & Fit/i }));

    expect(handleApply).toHaveBeenCalledTimes(1);
    expect(handleApply.mock.calls[0][4]).toBe(1);
  });

  it('automatically places CSV-selected Control Point on Row 1 of Plan Data Table when CadastralPlanModal opens', () => {
    const selectedCsvControl = {
      id: 'ctrl_csv',
      name: 'SGGA.CSV.CTRL/1',
      northingFt: 389500.0,
      eastingFt: 1310500.0,
      role: 'control' as const,
    };

    const { container } = render(
      <CadastralPlanModal
        isOpen={true}
        onClose={vi.fn()}
        datasetPoints={[]}
        datasetLines={[]}
        initialBeacons={sampleBeacons}
        initialControlPoint={selectedCsvControl}
      />
    );

    const table = container.querySelector('[data-plan-data-table="true"] table') as HTMLTableElement;
    expect(table).toBeTruthy();
    const rows = Array.from(table.querySelectorAll('tbody tr'));
    expect(rows.length).toBe(5);
    const firstRowCells = Array.from(rows[0].querySelectorAll('td')).map((td) =>
      (td.textContent || '').replace(/Double-click \/ Long-tap to edit/g, '').trim()
    );
    expect(firstRowCells[0]).toBe('SGGA.CSV.CTRL/1');
    expect(firstRowCells[5]).toBe('SGGA B1258/26/1');

    const tie = buildControlTieLine(selectedCsvControl, sampleBeacons[0]);
    expect(tie.beaconFrom).toBe('SGGA.CSV.CTRL/1');
    expect(tie.beaconTo).toBe('SGGA B1258/26/1');
  });
});
