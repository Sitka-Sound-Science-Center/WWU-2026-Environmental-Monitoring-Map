/**
 * @fileoverview Unit tests for `SummaryBar` and `ChartPanel`, rendered against a real
 * `MapState` with the layer's load status set directly.
 *
 * Checks the summary's labels and counts, that the chart lists each value with its color
 * and count and shows the total, that database text reaches the page only as text, and
 * that both follow the load status (nothing before it's ready, no chart for no features).
 *
 * Usage: `npm test -w map-frontend` from the repo root.
 */

import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { MapApi } from '../core/map-api';
import { LayerLoad, MapState } from '../core/map-state';
import { LayerManifest } from '../core/models';
import { BRAND_ROLE_COLORS } from '../layers/registry';
import { ChartPanel } from './chart-panel';
import { SummaryBar } from './summary-bar';

const LAYER: LayerManifest = {
  id: 'stations',
  title: 'Stations',
  default_visible: true,
  muted_label: 'Inactive',
  popup_fields: [],
  filters: [],
  breakdown: {
    property: 'station_type',
    title: 'Station types',
    values: [
      { value: 2, label: 'Tide gauge' },
      { value: 1, label: '<img src=x onerror="alert(1)">Weather' },
    ],
    fallback_label: 'No station type',
  },
};

const READY: LayerLoad = {
  status: 'ready',
  count: 5,
  mutedCount: 2,
  breakdown: [
    { value: 1, count: 3 },
    { value: 2, count: 1 },
    { value: null, count: 1 },
  ],
};

/**
 * Renders a component with the layer loaded into MapState and a load status.
 *
 * @param component The component to render.
 * @param load The layer's load status, or undefined for none yet.
 * @param layer The layer.
 * @return The fixture.
 */
async function render<T>(
  component: Type<T>,
  load: LayerLoad | undefined,
  layer: LayerManifest = LAYER,
): Promise<ComponentFixture<T>> {
  TestBed.configureTestingModule({
    imports: [component],
    providers: [{ provide: MapApi, useValue: { layers: () => of([layer]) } }],
  });
  const state = TestBed.inject(MapState);
  state.loadManifest();
  if (load) {
    state.setLayerLoad(layer.id, load);
  }
  const fixture = TestBed.createComponent(component);
  await fixture.whenStable();
  return fixture;
}

/**
 * Returns the trimmed text of each matching element.
 *
 * @param fixture The rendered component.
 * @param selector A CSS selector.
 * @return Their text.
 */
function texts<T>(fixture: ComponentFixture<T>, selector: string): string[] {
  return [...(fixture.nativeElement as HTMLElement).querySelectorAll(selector)].map((el) =>
    el.textContent!.replace(/\s+/g, ' ').trim(),
  );
}

describe('SummaryBar', () => {
  it('shows the layer title and muted label with their counts', async () => {
    const fixture = await render(SummaryBar, READY);
    expect(texts(fixture, 'p')).toEqual(['Stations: 5', 'Inactive: 2']);
  });

  it('leaves out the muted row for a layer without a muted label', async () => {
    const fixture = await render(SummaryBar, READY, { ...LAYER, muted_label: undefined });
    expect(texts(fixture, 'p')).toEqual(['Stations: 5']);
  });

  it('shows nothing until the layer has loaded', async () => {
    const fixture = await render(SummaryBar, { status: 'loading' });
    expect(texts(fixture, 'p')).toEqual([]);
  });
});

describe('ChartPanel', () => {
  it('titles the chart and lists each value with its color and count, then the fallback', async () => {
    const fixture = await render(ChartPanel, READY);
    const element = fixture.nativeElement as HTMLElement;

    expect(texts(fixture, 'h2')).toEqual(['Station types']);
    expect(element.querySelector('section')!.getAttribute('aria-labelledby')).toBe(
      element.querySelector('h2')!.id,
    );
    expect(texts(fixture, 'li .label')).toEqual([
      'Tide gauge',
      '<img src=x onerror="alert(1)">Weather',
      'No station type',
    ]);
    expect(texts(fixture, 'li .count')).toEqual(['1', '3', '1']);
    const swatch = element.querySelector<HTMLElement>('li .swatch')!;
    expect(swatch.style.backgroundColor).toBe('rgb(40, 71, 130)'); // BRAND_ROLE_COLORS[0]
    expect(BRAND_ROLE_COLORS[0]).toBe('#284782');
  });

  it('draws a donut slice per value, each with a title, and the total in the middle', async () => {
    const fixture = await render(ChartPanel, READY);
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg')!;

    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelectorAll('path').length).toBe(3);
    expect(texts(fixture, 'path title')[0]).toBe('Tide gauge: 1');
    expect(texts(fixture, 'text.total')).toEqual(['5']);
    expect(texts(fixture, 'text.total-label')).toEqual(['Stations']);
  });

  it('puts database text on the page only as text', async () => {
    const fixture = await render(ChartPanel, READY);
    expect((fixture.nativeElement as HTMLElement).querySelector('img')).toBeNull();
  });

  it('shows no chart before loading, with no features, or without a breakdown', async () => {
    expect(texts(await render(ChartPanel, undefined), 'h2')).toEqual([]);
    TestBed.resetTestingModule();
    expect(texts(await render(ChartPanel, { status: 'ready', count: 0 }), 'h2')).toEqual([]);
    TestBed.resetTestingModule();
    const plain = { ...LAYER, breakdown: undefined };
    expect(texts(await render(ChartPanel, READY, plain), 'h2')).toEqual([]);
  });

  it('shows the total but no slices when no counts were recorded', async () => {
    const fixture = await render(ChartPanel, { status: 'ready', count: 2 });
    expect(texts(fixture, 'li .label')).toEqual([]);
    expect(texts(fixture, 'text.total')).toEqual(['2']);
  });
});
