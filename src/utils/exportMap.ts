import { MapDataset } from '../types';
import { RESEARCH_METADATA } from './ghanaGrid';
import { toPng } from 'html-to-image';

/**
 * Export MapDataset to GeoJSON string
 */
export function exportToGeoJSON(dataset: MapDataset): string {
  const features = dataset.points.map((pt) => ({
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates: [pt.lon, pt.lat],
    },
    properties: {
      id: pt.id,
      name: pt.name,
      easting_ft: pt.eastingFt,
      northing_ft: pt.northingFt,
      crs: 'EPSG:2136 / EPSG:4326',
      ...pt.details,
    },
  }));

  dataset.lines.forEach((line) => {
    features.push({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: line.coordinates.map(([lat, lon]) => [lon, lat]),
      },
      properties: {
        id: line.id,
        name: line.name,
        type: 'transect_line',
      },
    } as any);
  });

  const geoJson = {
    type: 'FeatureCollection',
    metadata: {
      title: dataset.title,
      sourceFormat: dataset.sourceFormat,
      generatedBy: 'MapForge (Tetteh-Apotey EPSG:2136 Engine)',
      createdAt: new Date().toISOString(),
      citation: `${RESEARCH_METADATA.author} (${RESEARCH_METADATA.year}). DOI: ${RESEARCH_METADATA.doi}`,
    },
    features,
  };

  return JSON.stringify(geoJson, null, 2);
}

/**
 * Export MapDataset to KML XML string
 */
export function exportToKML(dataset: MapDataset): string {
  const placemarks = dataset.points
    .map(
      (pt) => `
    <Placemark>
      <name>${escapeXml(pt.name)}</name>
      <description>
        Lat: ${pt.lat}, Lon: ${pt.lon}
        Ghana Grid Easting: ${pt.eastingFt || 'N/A'} ft, Northing: ${pt.northingFt || 'N/A'} ft
      </description>
      <Point>
        <coordinates>${pt.lon},${pt.lat},0</coordinates>
      </Point>
    </Placemark>`
    )
    .join('');

  const linePlacemarks = dataset.lines
    .map(
      (line) => `
    <Placemark>
      <name>${escapeXml(line.name)}</name>
      <LineString>
        <tessellate>1</tessellate>
        <coordinates>
          ${line.coordinates.map(([lat, lon]) => `${lon},${lat},0`).join(' ')}
        </coordinates>
      </LineString>
    </Placemark>`
    )
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${escapeXml(dataset.title)}</name>
    <description>Exported from MapForge (Tetteh-Apotey EPSG:2136 Platform)</description>
    ${placemarks}
    ${linePlacemarks}
  </Document>
</kml>`;
}

/**
 * Export MapDataset to CSV string with both WGS84 and Ghana Grid coordinates
 */
export function exportToCSV(dataset: MapDataset): string {
  const headers = ['id', 'label', 'latitude_deg', 'longitude_deg', 'easting_gc_ft', 'northing_gc_ft', 'crs'];
  const rows = dataset.points.map((pt) => [
    pt.id,
    `"${pt.name.replace(/"/g, '""')}"`,
    pt.lat,
    pt.lon,
    pt.eastingFt || '',
    pt.northingFt || '',
    'EPSG:2136_GhanaGrid',
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

/**
 * Generate BibTeX citation for research publication figures created with MapForge
 */
export function getBibTeXCitation(dataset: MapDataset): string {
  return `@software{tetteh_apotey_mapforge_${dataset.id},
  author = {Tetteh-Apotey, Isaac},
  title = {MapForge: Geospatial Data Visualization Platform with Ghana Grid Support},
  year = {2026},
  publisher = {GitHub / Zenodo},
  doi = {10.5281/zenodo.18133088},
  url = {https://github.com/life2allsofts/MapForge},
  note = {Map Figure generated for "${dataset.title}" using EPSG:2136 War Office Transverse Mercator Transformation}
}`;
}

/**
 * Helper to trigger file download in browser
 */
export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const bstr = atob(parts[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

async function renderContainerToCanvasDataUrl(node: HTMLElement): Promise<string> {
  const rect = node.getBoundingClientRect();
  const width = Math.max(800, Math.round(rect.width));
  const height = Math.max(600, Math.round(rect.height));

  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available');

  ctx.scale(2, 2);

  // Background
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, width, height);

  // 1. Draw Map Tile Images
  const imgs = Array.from(node.querySelectorAll('img'));
  for (const img of imgs) {
    if (img.complete && img.naturalWidth > 0) {
      const imgRect = img.getBoundingClientRect();
      const dx = imgRect.left - rect.left;
      const dy = imgRect.top - rect.top;
      try {
        ctx.drawImage(img, dx, dy, imgRect.width, imgRect.height);
      } catch (e) {
        // ignore cross-origin tile error
      }
    }
  }

  // 2. Draw Vector Layers (SVGs)
  const svgs = Array.from(node.querySelectorAll('svg'));
  for (const svg of svgs) {
    const svgRect = svg.getBoundingClientRect();
    const dx = svgRect.left - rect.left;
    const dy = svgRect.top - rect.top;

    try {
      const svgString = new XMLSerializer().serializeToString(svg);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const svgImg = new Image();

      await new Promise((resolve) => {
        svgImg.onload = () => {
          try {
            ctx.drawImage(svgImg, dx, dy, svgRect.width, svgRect.height);
          } catch (e) {}
          URL.revokeObjectURL(url);
          resolve(null);
        };
        svgImg.onerror = () => {
          URL.revokeObjectURL(url);
          resolve(null);
        };
        svgImg.src = url;
      });
    } catch (e) {
      // ignore svg draw error
    }
  }

  // 3. Draw Marker Elements (.custom-map-marker)
  const markers = Array.from(node.querySelectorAll('.custom-map-marker'));
  markers.forEach((marker, idx) => {
    const mRect = marker.getBoundingClientRect();
    const cx = mRect.left - rect.left + mRect.width / 2;
    const cy = mRect.top - rect.top + mRect.height / 2;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, 2 * Math.PI);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${idx + 1}`, cx, cy);
    ctx.restore();
  });

  return canvas.toDataURL('image/png', 0.95);
}

export interface ExportPngOptions {
  includeTitle?: boolean;
  includeLegend?: boolean;
  includeHud?: boolean;
  hideUiControls?: boolean;
}

/**
 * Capture high-resolution DOM node as PNG image safely without cross-origin font errors or empty files
 */
export async function captureMapNodeToPNG(
  node: HTMLElement,
  filename: string = 'MapForge_Figure.png',
  options?: ExportPngOptions
): Promise<string> {
  const {
    includeTitle = true,
    includeLegend = true,
    includeHud = true,
    hideUiControls = true,
  } = options || {};

  // Track elements temporarily hidden during snapshot creation
  const hiddenElements: { el: HTMLElement; origDisplay: string }[] = [];

  const hideElement = (el: HTMLElement) => {
    hiddenElements.push({ el, origDisplay: el.style.display });
    el.style.display = 'none';
  };

  let dataUrl: string | null = null;

  try {
    // 1. Hide UI controls (zoom buttons, basemap switcher, fullscreen buttons)
    if (hideUiControls) {
      node.querySelectorAll('[data-export-hide="true"]').forEach((el) => {
        hideElement(el as HTMLElement);
      });
      node.querySelectorAll('.leaflet-control-zoom, .leaflet-control-container').forEach((el) => {
        hideElement(el as HTMLElement);
      });
    }

    // 2. Hide Title Badge Overlay if user unchecked it
    if (!includeTitle) {
      node.querySelectorAll('[data-export-element="title"]').forEach((el) => {
        hideElement(el as HTMLElement);
      });
    }

    // 3. Hide Legend Overlay if user unchecked it
    if (!includeLegend) {
      node.querySelectorAll('[data-export-element="legend"]').forEach((el) => {
        hideElement(el as HTMLElement);
      });
    }

    // 4. Hide Coordinate HUD if user unchecked it
    if (!includeHud) {
      node.querySelectorAll('[data-export-element="hud"]').forEach((el) => {
        hideElement(el as HTMLElement);
      });
    }

    dataUrl = await toPng(node, {
      quality: 0.95,
      pixelRatio: 2, // High DPI rendering
      cacheBust: false,
      fontEmbedCSS: '',
      skipFonts: true,
      filter: (domNode) => {
        if (domNode instanceof HTMLElement) {
          if (
            domNode.getAttribute('data-export-hide') === 'true' ||
            domNode.classList.contains('export-hide') ||
            domNode.classList.contains('leaflet-control-zoom')
          ) {
            return false;
          }
        }
        return true;
      },
    });
  } catch (err) {
    console.warn('Standard toPng capture failed:', err);
  } finally {
    // Note: Do not restore hidden elements yet if fallback is needed, we restore after fallback
  }

  const isValid = dataUrl && dataUrl.startsWith('data:image/png') && dataUrl.length > 2000;

  if (!isValid) {
    console.warn('html-to-image returned empty URL, using HTML5 Canvas composite fallback');
    try {
      dataUrl = await renderContainerToCanvasDataUrl(node);
    } catch (err) {
      console.error('Canvas fallback failed:', err);
    }
  }

  // Restore all hidden elements back to original display state
  hiddenElements.forEach(({ el, origDisplay }) => {
    el.style.display = origDisplay;
  });

  if (dataUrl && dataUrl.length > 200) {
    try {
      const blob = dataUrlToBlob(dataUrl);
      if (blob.size > 200) {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
        return dataUrl;
      }
    } catch (e) {
      console.error('Blob creation error, falling back to direct URL download:', e);
    }
  }

  throw new Error('Failed to generate non-empty PNG image file');
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
