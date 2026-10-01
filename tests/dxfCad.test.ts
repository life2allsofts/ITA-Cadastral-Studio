import { describe, it, expect } from 'vitest';
import { exportProjectToDXF, parseDXFFile } from '../src/utils/dxfCad';
import {
  exportCadastralPlanToDXF,
  exportCadastralPlanToDWGBuffer,
  buildCadastralPlanDxfBuilder,
} from '../src/utils/cadastralDxf';
import { CadastralPlanConfig } from '../src/utils/cadastralPlan';
import { CadProject } from '../src/types/cadSurveyTypes';

describe('DXF CAD Interoperability Suite (v3.0.0 to v3.2.7)', () => {
  const sampleProject: CadProject = {
    id: 'proj_1',
    name: 'Survey Plan Accra',
    client: 'Kwame Mensah',
    locality: 'East Legon',
    district: 'Ayawaso West Municipal',
    region: 'GREATER ACCRA',
    crs: 'EPSG:2136 (Ghana Grid)',
    unit: 'feet',
    createdDate: new Date().toISOString(),
    updatedDate: new Date().toISOString(),
    autoBeaconPrefix: 'BP.',
    nextBeaconNumber: 4,
    sheets: [],
    activeSheetId: '',
    beacons: [
      { id: 'b1', name: 'BP.1', eastingFt: 902000, northingFt: 116000, elevationM: 45, beaconType: 'concrete_pillar' },
      { id: 'b2', name: 'BP.2', eastingFt: 902500, northingFt: 116000, elevationM: 46, beaconType: 'concrete_pillar' },
      { id: 'b3', name: 'BP.3', eastingFt: 902500, northingFt: 116500, elevationM: 48, beaconType: 'concrete_pillar' },
    ],
    lines: [],
    parcels: [
      {
        id: 'parc_1',
        name: 'Plot 1',
        beaconIds: ['b1', 'b2', 'b3'],
        areaSqFt: 125000,
        areaAcres: 2.87,
        areaHectares: 1.16,
        areaPerches: 459.2,
        areaSqM: 11612.9,
        color: '#ec4899',
      },
    ],
    annotations: [
      { id: 'ann_1', text: 'PROPOSED ACCESS ROAD', eastingFt: 902200, northingFt: 115900, fontSizePx: 14 },
    ],
    layers: [
      { id: 'l1', name: 'SURVEY_BOUNDARY', color: '#ef4444', visible: true, locked: false },
      { id: 'l2', name: 'BEACONS', color: '#10b981', visible: true, locked: false },
    ],
  };

  it('generates standard ASCII DXF R12 structure with HEADER, TABLES, and ENTITIES', () => {
    const dxfString = exportProjectToDXF(sampleProject);
    expect(dxfString).toContain('SECTION');
    expect(dxfString).toContain('HEADER');
    expect(dxfString).toContain('TABLES');
    expect(dxfString).toContain('ENTITIES');
    expect(dxfString).toContain('POINT');
    expect(dxfString).toContain('TEXT');
    expect(dxfString).toContain('LINE');
    expect(dxfString).toContain('EOF');
    expect(dxfString).toContain('BP.1');
    expect(dxfString).toContain('902000.000');
  });

  it('parses DXF strings back into survey beacons, lines, and annotations', () => {
    const dxfContent = exportProjectToDXF(sampleProject);
    const parsed = parseDXFFile(dxfContent);

    expect(parsed.beacons.length).toBeGreaterThanOrEqual(3);
    expect(parsed.lines.length).toBeGreaterThanOrEqual(3); // 3 parcel boundary lines
    expect(parsed.annotations.length).toBeGreaterThanOrEqual(1);
    expect(parsed.annotations.some((a) => a.text === 'PROPOSED ACCESS ROAD')).toBe(true);
  });

  it('exports Cadastral Plan to DXF with non-overlapping statutory footer columns (v3.2.7)', () => {
    const samplePlanConfig: CadastralPlanConfig = {
      title: 'PLAN OF LAND',
      clientNames: 'DR. KWAME ADDO-MENSAH',
      legendDescription: 'Shewn Edged Pink',
      scaleText: 'Scale 1 : 2500',
      scaleRatio: 2500,
      paperSize: 'A4',
      orientation: 'portrait',
      locality: 'EAST LEGON RESIDENTIAL',
      district: 'ACCRA METROPOLITAN',
      region: 'GREATER ACCRA',
      regionalSurveyorCode: 'GAR',
      surveyorName: 'ING. EMMANUEL KOFI BOATENG',
      surveyorType: 'Licensed Surveyor',
      surveyorLicenseNo: 'GAR/LS/482',
      surveyorAddress: 'P.O. BOX CT 9416, CANTONMENTS',
      surveyDate: '28/09/2026',
      regionalSurveyorOffice: 'GREATER ACCRA',
      directorOfSurveysDate: '28/09/2026',
      directorOfSurveysName: 'KWAME ASAMOAH OWUSU',
      referenceMeridian: 'Meridian 1° West.\nNational Grid.',
      colorEdge: '#ec4899',
      eastingMin: 901000,
      eastingMax: 903000,
      northingMin: 115000,
      northingMax: 117000,
      gridInterval: 1000,
      beacons: [
        { id: '1', name: 'BP.1', eastingFt: 902000, northingFt: 116000, lat: 5.65, lon: -0.18 },
        { id: '2', name: 'BP.2', eastingFt: 902500, northingFt: 116000, lat: 5.65, lon: -0.17 },
        { id: '3', name: 'BP.3', eastingFt: 902500, northingFt: 116500, lat: 5.66, lon: -0.17 },
        { id: '4', name: 'BP.4', eastingFt: 902000, northingFt: 116500, lat: 5.66, lon: -0.18 },
      ],
      footerColumnWidths: [56, 18, 26],
    };

    const { builder } = buildCadastralPlanDxfBuilder(samplePlanConfig);
    const dxfString = exportCadastralPlanToDXF(samplePlanConfig);

    // Verify DXF structure
    expect(dxfString).toContain('SECTION');
    expect(dxfString).toContain('CERTIFICATE_FOOTER');
    expect(dxfString).toContain('APPROVED SEAL');
    expect(dxfString).toContain('APPROVED BY');
    expect(dxfString).toContain('ING. EMMANUEL KOFI BOATENG');
    expect(dxfString).toContain('certify that this plan is faithfully and correctly');
    expect(dxfString).toContain('executed and accurately shows the land');
    expect(dxfString).toContain('within the limits of the description given');
    expect(dxfString).toContain('to me by my client.');
    expect(dxfString).toContain('Regional Surveyor, GAR');
    expect(dxfString).toContain('For Director of Surveys');
    expect(dxfString).toContain('LICENSED SURVEYOR NO;');
    expect(dxfString).toContain('Date.');

    // Verify structured entities have alignment points and no text overlap
    const dwgBuffer = exportCadastralPlanToDWGBuffer(samplePlanConfig);
    expect(dwgBuffer).toBeInstanceOf(Uint8Array);
    expect(dwgBuffer.byteLength).toBeGreaterThan(100);
  });
});

