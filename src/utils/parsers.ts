import { MapDataset, MapPoint, MapLine, DatasetMetadata } from '../types';
import { ghanaGridToWGS84, wgs84ToGhanaGrid, detectCoordinateType } from './ghanaGrid';

/**
 * Parse Python code (matplotlib, folium, etc.) into structured MapDataset
 */
export function parsePythonCode(code: string): MapDataset {
  const points: MapPoint[] = [];
  const lines: MapLine[] = [];
  const metadata: DatasetMetadata = {
    sourceCode: code,
    dpi: 300,
    crsUsed: 'WGS84 (EPSG:4326)',
  };

  // 1. Extract figure title from ax.set_title("...") or plt.title("...")
  const titleMatch = code.match(/(?:ax\.set_title|plt\.title)\s*\(\s*["']([^"']+)["']/i);
  if (titleMatch) {
    metadata.figureTitle = titleMatch[1].replace(/\\n/g, ' ');
  } else {
    metadata.figureTitle = '';
  }

  // 2. Extract savefig filename from plt.savefig("...")
  const saveMatch = code.match(/plt\.savefig\s*\(\s*["']([^"']+)["']/i);
  if (saveMatch) {
    metadata.saveFilename = saveMatch[1];
  } else {
    metadata.saveFilename = 'Ghana_Validation_Map.png';
  }

  // 3. Extract xlabel & ylabel
  const xlabelMatch = code.match(/(?:ax\.set_xlabel|plt\.xlabel)\s*\(\s*["']([^"']+)["']/i);
  if (xlabelMatch) metadata.xlabel = xlabelMatch[1];
  const ylabelMatch = code.match(/(?:ax\.set_ylabel|plt\.ylabel)\s*\(\s*["']([^"']+)["']/i);
  if (ylabelMatch) metadata.ylabel = ylabelMatch[1];

  // 4. Try parsing array of dictionaries like:
  // clusters = [ {"name": "Accra (1–9)", "lat": 5.590, "lon": -0.182}, ... ]
  // or points = [ {"name": "...", "easting": 900000, "northing": 100000}, ... ]
  const dictArrayMatch = code.match(/(?:clusters|points|locations|data|nodes|control_points|sites)\s*=\s*\[([\s\S]*?)\]/i);

  let extractedItems: any[] = [];

  if (dictArrayMatch && dictArrayMatch[1]) {
    const rawArrayContent = dictArrayMatch[1];
    // Find all dictionary blocks {...}
    const dictRegex = /\{[^{}]+\}/g;
    const matches = rawArrayContent.match(dictRegex);

    if (matches) {
      matches.forEach((dictStr, idx) => {
        try {
          // Normalize Python dict syntax to valid JSON string
          const jsonStr = dictStr
            .replace(/'/g, '"')
            .replace(/([a-zA-Z0-9_]+)\s*:/g, '"$1":')
            .replace(/,\s*\}/g, '}');

          const obj = JSON.parse(jsonStr);
          extractedItems.push(obj);
        } catch (e) {
          // Regex fallback if JSON parse fails
          const nameM = dictStr.match(/["'](?:name|label|id|title|site)["']\s*:\s*["']([^"']+)["']/i);
          const latM = dictStr.match(/["'](?:lat|latitude|y)["']\s*:\s*([-+]?\d*\.?\d+)/i);
          const lonM = dictStr.match(/["'](?:lon|lng|longitude|x)["']\s*:\s*([-+]?\d*\.?\d+)/i);
          const eastM = dictStr.match(/["'](?:easting|e|x_gc)["']\s*:\s*([-+]?\d*\.?\d+)/i);
          const northM = dictStr.match(/["'](?:northing|n|y_gc)["']\s*:\s*([-+]?\d*\.?\d+)/i);

          if (latM && lonM) {
            extractedItems.push({
              name: nameM ? nameM[1] : `Point ${idx + 1}`,
              lat: parseFloat(latM[1]),
              lon: parseFloat(lonM[1]),
            });
          } else if (eastM && northM) {
            extractedItems.push({
              name: nameM ? nameM[1] : `Point ${idx + 1}`,
              easting: parseFloat(eastM[1]),
              northing: parseFloat(northM[1]),
            });
          }
        }
      });
    }
  }

  // Fallback scan across whole text if dict array didn't return items
  if (extractedItems.length === 0) {
    const looseDictRegex = /\{[^}]*?(?:lat|easting|northing|lon)[^}]*?\}/gi;
    const matches = code.match(looseDictRegex);
    if (matches) {
      matches.forEach((dictStr, idx) => {
        const nameM = dictStr.match(/["'](?:name|label|id|title)["']\s*:\s*["']([^"']+)["']/i);
        const latM = dictStr.match(/["'](?:lat|latitude)["']\s*:\s*([-+]?\d*\.?\d+)/i);
        const lonM = dictStr.match(/["'](?:lon|lng|longitude)["']\s*:\s*([-+]?\d*\.?\d+)/i);
        const eastM = dictStr.match(/["'](?:easting|e)["']\s*:\s*([-+]?\d*\.?\d+)/i);
        const northM = dictStr.match(/["'](?:northing|n)["']\s*:\s*([-+]?\d*\.?\d+)/i);

        if (latM && lonM) {
          extractedItems.push({
            name: nameM ? nameM[1] : `Point ${idx + 1}`,
            lat: parseFloat(latM[1]),
            lon: parseFloat(lonM[1]),
          });
        } else if (eastM && northM) {
          extractedItems.push({
            name: nameM ? nameM[1] : `Point ${idx + 1}`,
            easting: parseFloat(eastM[1]),
            northing: parseFloat(northM[1]),
          });
        }
      });
    }
  }

  // Convert extracted items into MapPoints
  extractedItems.forEach((item, index) => {
    let lat = 0;
    let lon = 0;
    let eastingFt: number | undefined;
    let northingFt: number | undefined;

    if (typeof item.lat === 'number' && typeof item.lon === 'number') {
      lat = item.lat;
      lon = item.lon;
      const ghanaRes = wgs84ToGhanaGrid(lat, lon);
      eastingFt = ghanaRes.eastingFt;
      northingFt = ghanaRes.northingFt;
    } else if (typeof item.easting === 'number' && typeof item.northing === 'number') {
      eastingFt = item.easting;
      northingFt = item.northing;
      const wgsRes = ghanaGridToWGS84(eastingFt, northingFt);
      lat = wgsRes.lat;
      lon = wgsRes.lon;
      metadata.crsUsed = 'Ghana Grid EPSG:2136 -> WGS84';
    }

    if (lat !== 0 || lon !== 0) {
      points.push({
        id: `pt_${index + 1}`,
        name: item.name || item.label || `Point ${index + 1}`,
        lat,
        lon,
        eastingFt,
        northingFt,
        markerStyle: 'circle',
        color: '#ef4444', // Red markers like 'ro' in matplotlib
        details: item,
      });
    }
  });

  // If points were extracted and transect flow is indicated in title/comments, construct transect line
  if (points.length >= 2) {
    const transectCoords: [number, number][] = points.map((p) => [p.lat, p.lon]);
    lines.push({
      id: 'transect_line_1',
      name: 'South to North Transect Pathway',
      coordinates: transectCoords,
      strokeColor: '#3b82f6',
      strokeWidth: 3,
      dashed: true,
    });
  }

  return {
    id: `dataset_${Date.now()}`,
    title: metadata.figureTitle || 'Python Matplotlib Rendered Map',
    description: `Generated from Python code snippet (${points.length} features detected)`,
    sourceFormat: 'code',
    points,
    lines,
    metadata,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Parse CSV file or raw string into MapDataset
 */
export function parseCSV(csvText: string, titleName: string = 'Imported CSV Map Data'): MapDataset {
  const linesRaw = csvText.trim().split(/\r?\n/).filter((line) => line.trim() !== '');
  if (linesRaw.length === 0) {
    throw new Error('CSV file is empty.');
  }

  const firstRowCells = linesRaw[0].split(',').map((cell) => cell.trim().replace(/['"]/g, ''));
  
  // Count how many cells in the first row are valid numbers
  const numericCellsCount = firstRowCells.filter((cell) => cell !== '' && !isNaN(Number(cell))).length;
  
  // Check if first row is a header row or data row
  const hasHeaderKeywords = firstRowCells.some((cell) => {
    const lower = cell.toLowerCase();
    return ['lat', 'latitude', 'lon', 'lng', 'longitude', 'easting', 'northing', 'label', 'name', 'site', 'station', 'point', 'x_gc', 'y_gc', 'n', 'e'].includes(lower);
  });

  // If 2 or more cells in first row are numbers and no header keywords, it's a data row!
  const hasHeader = hasHeaderKeywords || (numericCellsCount < 2 && isNaN(Number(firstRowCells[0])));

  let header: string[] = [];
  let startIndex = 0;

  if (hasHeader) {
    header = firstRowCells.map((h) => h.toLowerCase());
    startIndex = 1;
  } else {
    // Generate synthetic header
    header = firstRowCells.map((_, idx) => `col_${idx + 1}`);
    startIndex = 0;
  }

  // Detect column indices
  let labelIdx = header.findIndex((h) => ['label', 'name', 'id', 'site', 'cluster', 'station', 'point', 'pnt', 'pt'].includes(h));
  let eastingIdx = header.findIndex((h) => ['easting', 'easting_ft', 'easting_m', 'e', 'x_gc', 'east', 'easting_feet'].includes(h));
  let northingIdx = header.findIndex((h) => ['northing', 'northing_ft', 'northing_m', 'n', 'y_gc', 'north', 'northing_feet'].includes(h));
  let latIdx = header.findIndex((h) => ['lat', 'latitude', 'lat_wgs84', 'y_wgs84'].includes(h));
  let lonIdx = header.findIndex((h) => ['lng', 'lon', 'longitude', 'lon_wgs84', 'x_wgs84', 'long'].includes(h));

  // Handle generic 'x' and 'y' column names based on numeric range in first data row
  const genericXIdx = header.findIndex((h) => h === 'x');
  const genericYIdx = header.findIndex((h) => h === 'y');
  if (genericXIdx !== -1 && genericYIdx !== -1 && linesRaw.length > startIndex) {
    const sampleRow = linesRaw[startIndex].split(',').map((c) => c.trim().replace(/['"]/g, ''));
    const xVal = parseFloat(sampleRow[genericXIdx]);
    const yVal = parseFloat(sampleRow[genericYIdx]);
    if (!isNaN(xVal) && !isNaN(yVal)) {
      if (Math.abs(xVal) > 10000 || Math.abs(yVal) > 10000) {
        if (eastingIdx === -1) eastingIdx = genericXIdx;
        if (northingIdx === -1) northingIdx = genericYIdx;
      } else {
        if (lonIdx === -1) lonIdx = genericXIdx;
        if (latIdx === -1) latIdx = genericYIdx;
      }
    }
  }

  const points: MapPoint[] = [];
  let detectedFormat: 'wgs84' | 'ghana_grid' = 'wgs84';

  for (let i = startIndex; i < linesRaw.length; i++) {
    const row = linesRaw[i].split(',').map((cell) => cell.trim().replace(/['"]/g, ''));
    if (row.length < 2 || !row.some((cell) => cell !== '')) continue;

    let label = '';
    if (labelIdx !== -1 && row[labelIdx]) {
      label = row[labelIdx];
    } else {
      // Check if first column is non-numeric label
      if (isNaN(parseFloat(row[0])) && row[0] !== '') {
        label = row[0];
      } else {
        label = `Point ${points.length + 1}`;
      }
    }

    let lat = 0;
    let lon = 0;
    let eastingFt: number | undefined;
    let northingFt: number | undefined;

    if (northingIdx !== -1 && eastingIdx !== -1 && row[northingIdx] && row[eastingIdx]) {
      northingFt = parseFloat(row[northingIdx]);
      eastingFt = parseFloat(row[eastingIdx]);
      detectedFormat = 'ghana_grid';
      if (!isNaN(northingFt) && !isNaN(eastingFt)) {
        const wgsRes = ghanaGridToWGS84(eastingFt, northingFt);
        lat = wgsRes.lat;
        lon = wgsRes.lon;
      }
    } else if (latIdx !== -1 && lonIdx !== -1 && row[latIdx] && row[lonIdx]) {
      lat = parseFloat(row[latIdx]);
      lon = parseFloat(row[lonIdx]);
      if (!isNaN(lat) && !isNaN(lon)) {
        const ghanaRes = wgs84ToGhanaGrid(lat, lon);
        eastingFt = ghanaRes.eastingFt;
        northingFt = ghanaRes.northingFt;
      }
    } else {
      // Fallback: search numeric columns
      const numbers = row.map((val) => parseFloat(val)).filter((val) => !isNaN(val));
      if (numbers.length >= 2) {
        const coordType = detectCoordinateType(numbers[0], numbers[1]);
        if (coordType === 'wgs84') {
          if (Math.abs(numbers[0]) <= 15 && Math.abs(numbers[1]) <= 15) {
            lat = numbers[0];
            lon = numbers[1];
          } else {
            lon = numbers[0];
            lat = numbers[1];
          }
          const ghanaRes = wgs84ToGhanaGrid(lat, lon);
          eastingFt = ghanaRes.eastingFt;
          northingFt = ghanaRes.northingFt;
        } else {
          // Check which is easting and which is northing based on typical range
          // Eastings in Ghana are larger (~600k-1.2M ft), Northings are (~50k-1.5M ft)
          if (numbers[0] > 500000 && numbers[1] < numbers[0]) {
            eastingFt = numbers[0];
            northingFt = numbers[1];
          } else if (numbers[1] > 500000 && numbers[0] < numbers[1]) {
            eastingFt = numbers[1];
            northingFt = numbers[0];
          } else {
            eastingFt = numbers[0];
            northingFt = numbers[1];
          }
          const wgsRes = ghanaGridToWGS84(eastingFt, northingFt);
          lat = wgsRes.lat;
          lon = wgsRes.lon;
          detectedFormat = 'ghana_grid';
        }
      }
    }

    if (lat !== 0 || lon !== 0 || (eastingFt !== undefined && northingFt !== undefined)) {
      const details: Record<string, string | number> = {};
      header.forEach((colName, colIdx) => {
        if (row[colIdx] !== undefined) {
          details[colName] = row[colIdx];
        }
      });

      points.push({
        id: `csv_pt_${i + 1}_${Date.now()}`,
        name: label,
        lat,
        lon,
        eastingFt,
        northingFt,
        color: detectedFormat === 'ghana_grid' ? '#10b981' : '#3b82f6',
        markerStyle: 'circle',
        details,
      });
    }
  }

  return {
    id: `csv_dataset_${Date.now()}`,
    title: titleName,
    description: `CSV parsed successfully with ${points.length} spatial features (${detectedFormat === 'ghana_grid' ? 'Ghana Grid EPSG:2136' : 'WGS84'})`,
    sourceFormat: 'csv',
    points,
    lines: [],
    metadata: {
      figureTitle: '',
      crsUsed: detectedFormat === 'ghana_grid' ? 'Ghana Grid EPSG:2136' : 'WGS84 (EPSG:4326)',
    },
    createdAt: new Date().toISOString(),
  };
}

/**
 * Parse KML XML string into MapDataset
 */
export function parseKML(kmlText: string, filename: string = 'Imported KML File'): MapDataset {
  const points: MapPoint[] = [];
  const lines: MapLine[] = [];

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(kmlText, 'text/xml');

  const placemarks = xmlDoc.getElementsByTagName('Placemark');

  for (let i = 0; i < placemarks.length; i++) {
    const pm = placemarks[i];
    const nameEl = pm.getElementsByTagName('name')[0];
    const name = nameEl ? nameEl.textContent || `Feature ${i + 1}` : `Feature ${i + 1}`;

    const pointEl = pm.getElementsByTagName('Point')[0];
    if (pointEl) {
      const coordsEl = pointEl.getElementsByTagName('coordinates')[0];
      if (coordsEl && coordsEl.textContent) {
        const parts = coordsEl.textContent.trim().split(',');
        if (parts.length >= 2) {
          const lon = parseFloat(parts[0]);
          const lat = parseFloat(parts[1]);
          if (!isNaN(lat) && !isNaN(lon)) {
            const ghanaRes = wgs84ToGhanaGrid(lat, lon);
            points.push({
              id: `kml_pt_${i + 1}`,
              name,
              lat,
              lon,
              eastingFt: ghanaRes.eastingFt,
              northingFt: ghanaRes.northingFt,
              color: '#8b5cf6',
              markerStyle: 'pin',
            });
          }
        }
      }
    }

    const lineEl = pm.getElementsByTagName('LineString')[0];
    if (lineEl) {
      const coordsEl = lineEl.getElementsByTagName('coordinates')[0];
      if (coordsEl && coordsEl.textContent) {
        const rawCoords = coordsEl.textContent.trim().split(/\s+/);
        const lineCoords: [number, number][] = [];
        rawCoords.forEach((tupleStr) => {
          const parts = tupleStr.split(',');
          if (parts.length >= 2) {
            const lon = parseFloat(parts[0]);
            const lat = parseFloat(parts[1]);
            if (!isNaN(lat) && !isNaN(lon)) {
              lineCoords.push([lat, lon]);
            }
          }
        });
        if (lineCoords.length > 0) {
          lines.push({
            id: `kml_line_${i + 1}`,
            name,
            coordinates: lineCoords,
            strokeColor: '#8b5cf6',
            strokeWidth: 3,
          });
        }
      }
    }
  }

  return {
    id: `kml_dataset_${Date.now()}`,
    title: filename.replace('.kml', '').replace('.kmz', ''),
    description: `KML features loaded: ${points.length} points, ${lines.length} linear features`,
    sourceFormat: 'kml',
    points,
    lines,
    metadata: {
      figureTitle: `KML Visualizer: ${filename}`,
      crsUsed: 'WGS84 (KML Standard)',
    },
    createdAt: new Date().toISOString(),
  };
}

/**
 * Parse GeoJSON into MapDataset
 */
export function parseGeoJSON(geoJsonText: string, name: string = 'GeoJSON Layer'): MapDataset {
  const points: MapPoint[] = [];
  const lines: MapLine[] = [];

  const json = JSON.parse(geoJsonText);
  const features = json.type === 'FeatureCollection' ? json.features : json.type === 'Feature' ? [json] : [];

  features.forEach((feat: any, idx: number) => {
    const props = feat.properties || {};
    const featName = props.name || props.label || props.id || `Feature ${idx + 1}`;

    if (feat.geometry) {
      if (feat.geometry.type === 'Point') {
        const [lon, lat] = feat.geometry.coordinates;
        if (typeof lat === 'number' && typeof lon === 'number') {
          const ghanaRes = wgs84ToGhanaGrid(lat, lon);
          points.push({
            id: `geojson_pt_${idx + 1}`,
            name: featName,
            lat,
            lon,
            eastingFt: ghanaRes.eastingFt,
            northingFt: ghanaRes.northingFt,
            color: '#f59e0b',
            markerStyle: 'circle',
            details: props,
          });
        }
      } else if (feat.geometry.type === 'LineString') {
        const coords: [number, number][] = feat.geometry.coordinates.map(([lon, lat]: [number, number]) => [lat, lon]);
        lines.push({
          id: `geojson_line_${idx + 1}`,
          name: featName,
          coordinates: coords,
          strokeColor: '#f59e0b',
          strokeWidth: 3,
        });
      }
    }
  });

  return {
    id: `geojson_dataset_${Date.now()}`,
    title: name,
    description: `GeoJSON layer imported (${points.length} points, ${lines.length} lines)`,
    sourceFormat: 'geojson',
    points,
    lines,
    metadata: {
      figureTitle: name,
      crsUsed: 'EPSG:4326',
    },
    createdAt: new Date().toISOString(),
  };
}
