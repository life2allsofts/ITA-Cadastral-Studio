// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TopMenuBar } from '../src/components/TopMenuBar';
import { DEFAULT_SETTINGS } from '../src/types';

describe('TopMenuBar Dropdown Interaction', () => {
  it('opens and closes drawing suite dropdown on click', () => {
    const { container } = render(
      <TopMenuBar
        isVisible={true}
        onToggleVisibility={vi.fn()}
        activeTab="csv"
        onSelectTab={vi.fn()}
        isSidePanelOpen={false}
        onToggleDataTable={vi.fn()}
        settings={{
          theme: 'dark',
          basemap: 'carto-dark',
          autoSave: true,
          showScaleBar: true,
          showCoordinateHUD: true,
          showNavInspector: true,
          measurementUnit: 'metric',
          surveyStandard: 'ghana',
          ghanaGridUnit: 'feet',
          ghanaGridSystem: 'ghana_national',
          ghanaGridPrecision: 2,
          wgs84Precision: 5,
          markerDensity: 'normal',
          showBoundaryLengths: true,
          showBoundaryBearings: true,
          showParcelSchedule: true,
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

    // Before click: no Point Tool
    expect(screen.queryByText(/Single Point Marker/i)).toBeNull();

    // Simulate real browser click sequence: mouseDown then click
    fireEvent.mouseDown(drawingSuiteBtn);
    fireEvent.click(drawingSuiteBtn);

    const wrapper = drawingSuiteBtn.parentElement?.parentElement;
    console.log('Wrapper HTML after click:', wrapper?.outerHTML);

    // Check if dropdown rendered
    const pointOption = screen.queryByText(/Point Marker Tool/i);
    console.log('After click, pointOption exists:', !!pointOption);
    expect(pointOption).not.toBeNull();
  });
});
