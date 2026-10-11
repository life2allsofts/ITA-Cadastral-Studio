import JSZip from 'jszip';

export interface AutoLispFile {
  name: string;
  description: string;
  size: string;
}

export const ITACAD_FILES: AutoLispFile[] = [
  { name: 'ITACAD.lsp', description: 'Main AutoCAD Command Entry Point (commands: ITACAD and ITA)', size: '5.8 KB' },
  { name: 'mf-core.lsp', description: 'Core math, layer setup, distance/bearing, and CSV parser', size: '5.4 KB' },
  { name: 'mf-layout.lsp', description: 'A4–A0 paper math, 1,000 ft grid cells, and auto-framing', size: '2.3 KB' },
  { name: 'mf-draw-grid.lsp', description: 'Ghana Grid net, neatline crosshair ticks, and coordinate text', size: '2.6 KB' },
  { name: 'mf-draw-boundary.lsp', description: 'Parcel boundary polyline, red inset ribbon, and beacons', size: '3.6 KB' },
  { name: 'mf-draw-header.lsp', description: 'Statutory Republic of Ghana title block, North arrow, scale', size: '3.0 KB' },
  { name: 'mf-draw-table.lsp', description: 'Plan Data boundary schedule table with bearings and acreage', size: '3.8 KB' },
  { name: 'mf-draw-footer.lsp', description: 'Statutory 3-column Lands Commission footer and seal area', size: '3.2 KB' },
  { name: 'mf-draw-diagram.lsp', description: 'Diagram of Survey with radiating rays and double-arrow tie', size: '5.1 KB' },
  { name: 'vivian.csv', description: 'Statutory 6-point survey sample (Control + 4 Corners + Closure)', size: '260 B' },
  { name: 'sample-6pt.csv', description: 'Sample Ghana Survey CSV (Control Station + 4 Corners + Closure Station)', size: '260 B' },
  { name: 'README.md', description: 'Full installation, APPLOAD, and command documentation', size: '5.6 KB' },
];

/**
 * Downloads all ITACAD companion files as a single ZIP archive
 */
export async function downloadItaCadZip(): Promise<void> {
  const zip = new JSZip();
  const folder = zip.folder('ITACAD') || zip;

  // Fetch all files from public/ITACAD
  for (const item of ITACAD_FILES) {
    try {
      const response = await fetch(`/ITACAD/${item.name}`);
      if (response.ok) {
        const text = await response.text();
        folder.file(item.name, text);
      }
    } catch (err) {
      console.warn(`Failed to package ${item.name} into ZIP:`, err);
    }
  }

  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ITACAD-AutoCAD-Companion.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Downloads a single file from the ITACAD suite
 */
export function downloadItaCadFile(filename: string): void {
  const a = document.createElement('a');
  a.href = `/ITACAD/${filename}`;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
