/**
 * @fileoverview Zoom buttons, a fit button, the basemap toggle and the landmark toggle, in
 * the bottom-left corner.
 *
 * Replaces Leaflet's zoom control (MapView turns it off). It owns the basemap: once the
 * map exists it shows `BASEMAPS[0]` (satellite), and the toggle swaps in the next one. The
 * toggle is labelled with the view it switches to. Every tile layer stops at the map's own
 * max zoom, which MapView caps because the points are approximate. The zoom buttons are
 * disabled at the map's closest and farthest zoom. The fit button, below them, asks MapView
 * to fit the view to every marker drawn (`fitAll`), since MapView owns the markers and
 * knows the panels to keep them clear of. It's disabled while nothing is drawn. The
 * landmark toggle, above the basemap toggle, asks MapView to show or hide the Science
 * Center logo (`toggleLandmarks`), and like the basemap toggle is labelled with what it
 * does next.
 *
 * Usage:
 *   <map-controls [map]="leafletMap" [canFit]="hasFeatures()" [landmarksShown]="shown()"
 *     (fitAll)="fitAll()" (toggleLandmarks)="toggleLandmarks()" />
 */

import { Component, computed, effect, input, output, signal } from '@angular/core';
import * as L from 'leaflet';
import { BASEMAPS } from './basemaps';

/** The bottom-left map controls. */
@Component({
  selector: 'map-controls',
  templateUrl: './map-controls.html',
  styleUrl: './map-controls.scss',
})
export class MapControls {
  /** The Leaflet map, or null until MapView has created it. */
  readonly map = input<L.Map | null>(null);
  /** Whether there are markers to fit the view to. */
  readonly canFit = input(false);
  /** Emitted when the fit button is clicked. */
  readonly fitAll = output<void>();
  /** Whether the landmarks are on the map. */
  readonly landmarksShown = input(true);
  /** Emitted when the landmark toggle is clicked. */
  readonly toggleLandmarks = output<void>();

  /** Which basemap is shown, as an index into `BASEMAPS`. */
  protected readonly basemapIndex = signal(0);
  /** The map's current zoom, or null before the map exists. */
  private readonly zoom = signal<number | null>(null);

  /** The basemap the toggle switches to. */
  protected readonly nextBasemap = computed(
    () => BASEMAPS[(this.basemapIndex() + 1) % BASEMAPS.length],
  );
  /** Whether the map can zoom in further. */
  protected readonly canZoomIn = computed(() => {
    const map = this.map();
    const zoom = this.zoom();
    return map !== null && zoom !== null && zoom < map.getMaxZoom();
  });
  /** Whether the map can zoom out further. */
  protected readonly canZoomOut = computed(() => {
    const map = this.map();
    const zoom = this.zoom();
    return map !== null && zoom !== null && zoom > map.getMinZoom();
  });

  /**
   * Keeps the chosen basemap on the map, and tracks the zoom.
   *
   * Usage: instantiated by Angular; not called directly.
   */
  constructor() {
    effect((onCleanup) => {
      const map = this.map();
      if (!map) {
        return;
      }
      const basemap = BASEMAPS[this.basemapIndex()];
      const tiles = L.tileLayer(basemap.url, {
        maxZoom: map.getMaxZoom(),
        attribution: basemap.attribution,
      }).addTo(map);
      onCleanup(() => tiles.remove());
    });

    effect((onCleanup) => {
      const map = this.map();
      if (!map) {
        return;
      }
      const update = () => this.zoom.set(map.getZoom());
      update();
      map.on('zoomend', update);
      onCleanup(() => map.off('zoomend', update));
    });
  }

  /**
   * Zooms the map in one step.
   *
   * Usage: bound to the + button.
   */
  protected zoomIn(): void {
    this.map()?.zoomIn();
  }

  /**
   * Zooms the map out one step.
   *
   * Usage: bound to the − button.
   */
  protected zoomOut(): void {
    this.map()?.zoomOut();
  }

  /**
   * Switches to the next basemap.
   *
   * Usage: bound to the toggle.
   */
  protected toggleBasemap(): void {
    this.basemapIndex.update((index) => (index + 1) % BASEMAPS.length);
  }
}
