// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { TopMenuBar } from '../src/components/TopMenuBar';

describe('TopMenuBar Dropdown Interaction', () => {
  afterEach(() => {
    cleanup();
  });

  it('opens and closes drawing suite dropdown on click', () => {
    render(
      <TopMenuBar
        isVisible={true}
        onToggleVisibility={vi.fn()}
        onNewProject={vi.fn()}
        activeTab="csv"
        onSelectTab={vi.fn()}
        isSidePanelOpen={false}
        onToggleDataTable={vi.fn()}
        settings={{
          theme: 'slate',
          darkMode: true,
          defaultBasemap: 'osm',
          coordDisplayMode: 'both',
          autoConnectTransect: false,
          showGridOverlay: false,
          gridOverlayMode: 'none',
          showGeoGrid: false,
          showGhanaGrid: false,
          showPointLabels: true,
          showCanvasInspector: false,
          showCanvasLegend: true,
          showCanvasControls: false,
          showNavInspector: true,
          exportDpi: 300,
        }}
        onUpdateSettings={vi.fn()}
        activeDrawTool="none"
        onSelectDrawTool={vi.fn()}
        isCoordToolOpen={false}
        onToggleCoordTool={vi.fn()}
        isFullscreen={false}
        onToggleFullscreen={vi.fn()}
        cursorPos={null}
      />
    );

    const drawingSuiteBtn = screen.getByText('Drawing Suite');
    expect(drawingSuiteBtn).toBeDefined();

    // Before click: no Point Marker Tool option
    expect(screen.queryByText(/Point Marker Tool/i)).toBeNull();

    // Click to open dropdown
    fireEvent.click(drawingSuiteBtn);

    // Check if dropdown rendered
    const pointOption = screen.queryByText(/Point Marker Tool/i);
    expect(pointOption).not.toBeNull();
  });

  it('opens overlays menu and allows toggling Ghana Grid and Geo Grid', () => {
    const handleUpdateSettings = vi.fn();
    render(
      <TopMenuBar
        isVisible={true}
        onToggleVisibility={vi.fn()}
        onNewProject={vi.fn()}
        activeTab="csv"
        onSelectTab={vi.fn()}
        isSidePanelOpen={false}
        onToggleDataTable={vi.fn()}
        settings={{
          theme: 'slate',
          darkMode: true,
          defaultBasemap: 'osm',
          coordDisplayMode: 'both',
          autoConnectTransect: false,
          showGridOverlay: false,
          gridOverlayMode: 'none',
          showGeoGrid: false,
          showGhanaGrid: false,
          showPointLabels: true,
          showCanvasInspector: false,
          showCanvasLegend: true,
          showCanvasControls: false,
          showNavInspector: true,
          exportDpi: 300,
        }}
        onUpdateSettings={handleUpdateSettings}
        activeDrawTool="none"
        onSelectDrawTool={vi.fn()}
        isCoordToolOpen={false}
        onToggleCoordTool={vi.fn()}
        isFullscreen={false}
        onToggleFullscreen={vi.fn()}
        cursorPos={null}
      />
    );

    const overlaysBtns = screen.getAllByText('Overlays & HUD');
    const overlaysBtn = overlaysBtns[0].closest('button')!;
    expect(overlaysBtn).toBeDefined();

    // Open Overlays dropdown
    fireEvent.click(overlaysBtn);

    // Find Ghana National Grid button in dropdown
    const ghanaGridOption = screen.getByText('Ghana National Grid').closest('button')!;
    expect(ghanaGridOption).toBeDefined();

    // Click to turn ON Ghana National Grid
    fireEvent.click(ghanaGridOption);
    expect(handleUpdateSettings).toHaveBeenCalledWith({ showGhanaGrid: true });

    // Find Geo Grid button in dropdown
    const geoGridOption = screen.getByText('Geo Grid (Lat / Lon)').closest('button')!;
    expect(geoGridOption).toBeDefined();

    // Click to turn ON Geo Grid
    fireEvent.click(geoGridOption);
    expect(handleUpdateSettings).toHaveBeenCalledWith({ showGeoGrid: true });
  });
});
