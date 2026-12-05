import proj4 from 'proj4';
import { GhanaGridConversionResult, ResearchMetadata } from '../types';

export const RESEARCH_METADATA: ResearchMetadata = {
  title: "Bridging the Desktop-Mobile Divide: Regional Optimization of Ghana's National Grid for Mobile and Web Applications",
  author: "Isaac Tetteh-Apotey",
  role: "Geomatics Engineer & Software Developer (GhIS Member)",
  doi: "10.5281/zenodo.18133088",
  zenodoUrl: "https://zenodo.org/doi/10.5281/zenodo.18133088",
  githubUrl: "https://github.com/life2allsofts/ITA-Cadastral-Studio",
  publisher: "GitHub / Zenodo",
  year: 2026,
  epsgCode: "EPSG:2136",
  surveyFootConversion: 0.3047997101815088,
};

// Define EPSG:2136 Ghana National Grid (War Office Transverse Mercator, Gold Coast Datum)
export const GHANA_GRID_PROJ = `+proj=tmerc +lat_0=4.666666666666667 +lon_0=-1 +k=0.99975 +x_0=274319.7391633579 +y_0=0 +a=6378300 +b=6356751.689189189 +towgs84=-199,32,322,0,0,0,0 +units=m +no_defs`;
export const WGS84_PROJ = 'EPSG:4326';

// Register with proj4
proj4.defs('EPSG:2136', GHANA_GRID_PROJ);

export const GOLD_COAST_FOOT_TO_METER = 0.3047997101815088;

/**
 * Convert Ghana Grid coordinates (Gold Coast Feet or Meters) to WGS84 (lat/lon in degrees)
 */
export function ghanaGridToWGS84(
  eastingInput: number,
  northingInput: number,
  isFeet: boolean = true
): GhanaGridConversionResult {
  // Convert input to both Feet and Meters
  let eastingFt = isFeet ? eastingInput : eastingInput / GOLD_COAST_FOOT_TO_METER;
  let northingFt = isFeet ? northingInput : northingInput / GOLD_COAST_FOOT_TO_METER;

  let eastingM = eastingFt * GOLD_COAST_FOOT_TO_METER;
  let northingM = northingFt * GOLD_COAST_FOOT_TO_METER;

  // Transform meter values using proj4 from EPSG:2136 to WGS84
  let [lon, lat] = proj4('EPSG:2136', WGS84_PROJ, [eastingM, northingM]);

  return {
    eastingFt: Math.round(eastingFt * 100) / 100,
    northingFt: Math.round(northingFt * 100) / 100,
    eastingM: Math.round(eastingM * 100) / 100,
    northingM: Math.round(northingM * 100) / 100,
    lat: Math.round(lat * 1000000) / 1000000,
    lon: Math.round(lon * 1000000) / 1000000,
    zone: 'Ghana National Grid (EPSG:2136)',
    accuracyEstimate: '±0.15m (Regional Optimized)',
  };
}

/**
 * Convert WGS84 (lat, lon in degrees) to Ghana Grid coordinates
 */
export function wgs84ToGhanaGrid(lat: number, lon: number): GhanaGridConversionResult {
  // Transform WGS84 (lon, lat) to EPSG:2136 (returns easting/northing in meters)
  let [eastingM, northingM] = proj4(WGS84_PROJ, 'EPSG:2136', [lon, lat]);

  let eastingFt = eastingM / GOLD_COAST_FOOT_TO_METER;
  let northingFt = northingM / GOLD_COAST_FOOT_TO_METER;

  return {
    eastingFt: Math.round(eastingFt * 100) / 100,
    northingFt: Math.round(northingFt * 100) / 100,
    eastingM: Math.round(eastingM * 100) / 100,
    northingM: Math.round(northingM * 100) / 100,
    lat: Math.round(lat * 1000000) / 1000000,
    lon: Math.round(lon * 1000000) / 1000000,
    zone: 'Ghana National Grid (EPSG:2136)',
    accuracyEstimate: '±0.15m (Regional Optimized)',
  };
}

/**
 * Automatically determine if coordinates look like Ghana Grid (high numbers) or WGS84 lat/lon (-3 to 2 lon, 4 to 12 lat)
 */
export function detectCoordinateType(
  col1Val: number,
  col2Val: number
): 'wgs84' | 'ghana_grid_ft' | 'ghana_grid_m' {
  // If col1Val is in range 4-12 (Ghana latitude) and col2Val is in range -4 to 2 (Ghana longitude)
  const isLat1 = col1Val >= 4 && col1Val <= 12;
  const isLon2 = col2Val >= -4 && col2Val <= 2;
  const isLon1 = col1Val >= -4 && col1Val <= 2;
  const isLat2 = col2Val >= 4 && col2Val <= 12;

  if ((isLat1 && isLon2) || (isLon1 && isLat2)) {
    return 'wgs84';
  }

  // Ghana Grid Survey Feet usually range: Eastings 600,000 - 1,200,000 ft, Northings 50,000 - 1,500,000 ft
  if (Math.abs(col1Val) > 50000 || Math.abs(col2Val) > 50000) {
    if (Math.abs(col1Val) > 500000 || Math.abs(col2Val) > 500000) {
      return 'ghana_grid_ft';
    }
    return 'ghana_grid_m';
  }

  return 'wgs84';
}
