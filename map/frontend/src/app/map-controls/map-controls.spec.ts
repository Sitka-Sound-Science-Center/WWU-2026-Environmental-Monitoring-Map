/**
 * @fileoverview Unit tests for `MapControls`, against a real Leaflet map in jsdom.
 *
 * Checks that it shows the satellite basemap first, that the toggle swaps basemaps and
 * names the view it switches to, that tiles stop at the map's max zoom, and that the zoom
 * buttons zoom and are disabled at the limits, and that the fit button asks for a fit
 * only when there is something to fit, and that the landmark toggle names what it does
 * and asks for the change.
 *
 * Usage: `npm test -w map-frontend` from the repo root.
 */

import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import * as L from 'leaflet';
import { BASEMAPS } from './basemaps';
import { MapControls } from './map-controls';

/** Hosts the controls with a map that the test sets. */
@Component({
  imports: [MapControls],
  template: `<map-controls
    [map]="map()"
    [canFit]="canFit()"
    [landmarksShown]="landmarksShown()"
    (fitAll)="fits = fits + 1"
    (toggleLandmarks)="landmarkToggles = landmarkToggles + 1"
  />`,
})
class Host {
  readonly map = signal<L.Map | null>(null);
  readonly canFit = signal(false);
  readonly landmarksShown = signal(true);
  fits = 0;
  landmarkToggles = 0;
}

/**
 * Renders the controls over a fresh Leaflet map.
 *
 * @param zoom The map's starting zoom.
 * @return The fixture and the map.
 */
async function render(zoom = 10): Promise<{ fixture: ComponentFixture<Host>; map: L.Map }> {
  const container = document.createElement('div');
  document.body.append(container);
  const map = L.map(container, { maxZoom: 14, zoomControl: false, zoomAnimation: false });
  map.setView([57.05, -135.33], zoom);
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.map.set(map);
  await fixture.whenStable();
  return { fixture, map };
}

/**
 * Lists the map's tile layers.
 *
 * @param map The map.
 * @return Its tile layers.
 */
function tileLayers(map: L.Map): L.TileLayer[] {
  const tiles: L.TileLayer[] = [];
  map.eachLayer((layer) => {
    if (layer instanceof L.TileLayer) {
      tiles.push(layer);
    }
  });
  return tiles;
}

/**
 * Finds a button in the controls.
 *
 * @param fixture The rendered host.
 * @param selector A CSS selector.
 * @return The button.
 */
function button(fixture: ComponentFixture<Host>, selector: string): HTMLButtonElement {
  return (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(selector)!;
}

describe('MapControls', () => {
  it('draws nothing until the map exists', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(button(fixture, '[aria-label="Zoom in"]').disabled).toBe(true);
    expect(button(fixture, '[aria-label="Zoom out"]').disabled).toBe(true);
  });

  it('shows the satellite basemap first, capped at the map max zoom', async () => {
    const { map } = await render();
    const tiles = tileLayers(map);
    expect(tiles.length).toBe(1);
    expect(tiles[0].options.maxZoom).toBe(14);
    expect(tiles[0].getAttribution!()).toBe(BASEMAPS[0].attribution);
  });

  it('the toggle swaps basemaps and names the view it switches to', async () => {
    const { fixture, map } = await render();
    const toggle = button(fixture, '.basemap');
    expect(toggle.textContent!.trim()).toBe('Switch to street map');

    toggle.click();
    await fixture.whenStable();
    expect(tileLayers(map).map((t) => t.getAttribution!())).toEqual([BASEMAPS[1].attribution]);
    expect(toggle.textContent!.trim()).toBe('Switch to satellite');

    toggle.click();
    await fixture.whenStable();
    expect(tileLayers(map).map((t) => t.getAttribution!())).toEqual([BASEMAPS[0].attribution]);
  });

  it('zooms in and out, and disables a button at the limit', async () => {
    const { fixture, map } = await render(13);
    const zoomIn = button(fixture, '[aria-label="Zoom in"]');
    const zoomOut = button(fixture, '[aria-label="Zoom out"]');
    expect(zoomIn.disabled).toBe(false);

    zoomIn.click();
    await fixture.whenStable();
    expect(map.getZoom()).toBe(14);
    expect(zoomIn.disabled).toBe(true);

    zoomOut.click();
    await fixture.whenStable();
    expect(map.getZoom()).toBe(13);
    expect(zoomIn.disabled).toBe(false);
  });

  it('the fit button is disabled with nothing to fit, and asks for a fit when clicked', async () => {
    const { fixture } = await render();
    const fit = button(fixture, '.fit');
    expect(fit.getAttribute('aria-label')).toBe('Fit all markers on screen');
    expect(fit.disabled).toBe(true);

    fixture.componentInstance.canFit.set(true);
    await fixture.whenStable();
    expect(fit.disabled).toBe(false);
    fit.click();
    expect(fixture.componentInstance.fits).toBe(1);
  });

  it('the landmark toggle names what it does and asks for the change', async () => {
    const { fixture } = await render();
    const toggle = button(fixture, '.landmarks');
    expect(toggle.textContent!.trim()).toBe('Hide Science Center');

    toggle.click();
    expect(fixture.componentInstance.landmarkToggles).toBe(1);

    fixture.componentInstance.landmarksShown.set(false);
    await fixture.whenStable();
    expect(toggle.textContent!.trim()).toBe('Show Science Center');
  });

  it('disables zoom out at the farthest zoom', async () => {
    const { fixture } = await render(0);
    expect(button(fixture, '[aria-label="Zoom out"]').disabled).toBe(true);
  });
});
