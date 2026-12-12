/**
 * @fileoverview Full-page Leaflet map that draws every visible layer from the manifest.
 *
 * Loads the manifest through `MapState`, then fetches and draws each `default_visible`
 * layer's features with `MapApi`. Markers come from `layers/markers.ts`, styled by
 * `layers/registry.ts`, and open a popup built from the layer's `popup_fields` and
 * `location_note`. Features with `muted: true` are greyed out. While a layer's
 * `style_by` is active, markers are colored by it (`layers/style-by.ts`), and `Legend`
 * explains the colors. Nothing here knows which
 * layers exist. Each layer is redrawn whenever its filter values in `MapState` change
 * (set by `FilterPanel`). An empty result shows a message over the map, and a failure
 * (backend down, masking unavailable) shows an error with a Retry button.
 * Zoom is capped at `MAX_ZOOM`, because the points are approximate.
 *
 * Layout: the filter menu floats in the top-left corner with the summary bar beside it,
 * the station types chart (`ChartPanel`) in the top right, the zoom buttons and basemap
 * toggle (`MapControls`, which owns the basemap) in the bottom left, and the legend above
 * the SSSC logo button (`Info`) in the bottom right. Leaflet's own zoom control is off.
 * The first fit to the features is padded by the panels' rendered sizes (`fit-padding.ts`).
 * When a layer has a `breakdown`, its drawn features are counted by it for the chart.
 * Fixed landmarks (`layers/landmarks.ts`, the Science Center) are drawn above the layers,
 * as one group the controls' landmark toggle shows and hides, and don't count toward
 * fitting the view.
 *
 * Usage: routed at `''` in `app.routes.ts`; rendered as `<map-map>`.
 */

import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import { Subscription } from 'rxjs';
import { MapApi, describeApiError } from '../core/map-api';
import { MapState } from '../core/map-state';
import { FeatureCollection, FilterValues, LayerManifest } from '../core/models';
import { LANDMARKS, createLandmarkMarker } from '../layers/landmarks';
import { createMarker } from '../layers/markers';
import { buildPopup } from '../layers/popup';
import { styleFor } from '../layers/registry';
import { featureColors, featureEntries, isStyleByActive, styleByPalette } from '../layers/style-by';
import { FilterPanel } from '../filter-panel/filter-panel';
import { Info } from '../info/info';
import { Legend } from '../legend/legend';
import { MapControls } from '../map-controls/map-controls';
import { breakdownCounts } from '../summary/breakdown';
import { ChartPanel } from '../summary/chart-panel';
import { SummaryBar } from '../summary/summary-bar';
import { emptyMessage } from './empty-message';
import { layerErrorMessage, manifestErrorMessage } from './error-message';
import { fitPadding } from './fit-padding';

/** Where the map starts, before any layer loads: Sitka, AK. */
export const INITIAL_CENTER: L.LatLngExpression = [57.04907, -135.33905];
export const INITIAL_ZOOM = 10;
/**
 * Closest zoom allowed. Points are masked 250-500 m from the truth, so zooming further
 * would imply a precision they don't have.
 */
export const MAX_ZOOM = 14;
/** Closest zoom when fitting the map to the first layer's features. */
export const FIT_MAX_ZOOM = 12;
/** Space kept between fitted features and the panels, and at the map's edges (px). */
export const FIT_GAP = 16;

/** Map page: owns the Leaflet map and one feature group per drawn layer. */
@Component({
  selector: 'map-map',
  imports: [ChartPanel, FilterPanel, Info, Legend, MapControls, SummaryBar],
  templateUrl: './map.html',
  styleUrl: './map.scss',
})
export class MapView {
  private readonly api = inject(MapApi);
  private readonly state = inject(MapState);
  private readonly container = viewChild.required<ElementRef<HTMLDivElement>>('map');
  private readonly topLeft = viewChild.required<ElementRef<HTMLElement>>('topLeft');
  private readonly summary = viewChild.required<ElementRef<HTMLElement>>('summary');
  private readonly topRight = viewChild.required<ElementRef<HTMLElement>>('topRight');
  private readonly bottomLeft = viewChild.required<ElementRef<HTMLElement>>('bottomLeft');
  private readonly bottomRight = viewChild.required<ElementRef<HTMLElement>>('bottomRight');

  /** The Leaflet map, once it has been created after the first render. */
  private readonly map = signal<L.Map | null>(null);
  /** The Leaflet map, for the controls. */
  protected readonly leaflet = this.map.asReadonly();
  /** The drawn feature group for each layer id. */
  private readonly drawn = new Map<string, L.FeatureGroup>();
  /** The landmark markers, on the map while `landmarksShown` is true. */
  private readonly landmarks = L.layerGroup(
    LANDMARKS.map((landmark) => createLandmarkMarker(landmark)),
  );
  /** Whether the landmarks are shown. They start shown; the controls' toggle flips this. */
  protected readonly landmarksShown = signal(true);
  /** Whether the view has been fitted to features yet. */
  private fitted = false;

  /**
   * What went wrong, if anything: the manifest failing, or each visible layer that
   * failed to load (server unreachable, masking unavailable, ...).
   */
  protected readonly errors = computed(() => {
    const manifestError = this.state.manifestError();
    if (this.state.manifestStatus() === 'error' && manifestError) {
      return [{ id: 'manifest', text: manifestErrorMessage(manifestError) }];
    }
    return this.state.visibleLayers().flatMap((layer) => {
      const load = this.state.layerLoads()[layer.id];
      return load?.status === 'error' && load.error
        ? [{ id: layer.id, text: layerErrorMessage(layer, load.error) }]
        : [];
    });
  });

  /** Whether any visible layer has drawn features, so the fit button has something to fit. */
  protected readonly hasFeatures = computed(() =>
    this.state.visibleLayers().some((layer) => (this.state.layerLoads()[layer.id]?.count ?? 0) > 0),
  );

  /** One message for each visible layer that loaded with no features. */
  protected readonly emptyMessages = computed(() =>
    this.state
      .visibleLayers()
      .filter((layer) => {
        const load = this.state.layerLoads()[layer.id];
        return load?.status === 'ready' && load.count === 0;
      })
      .map((layer) => emptyMessage(layer, this.state.filtersFor(layer.id))),
  );

  /**
   * Creates the Leaflet map after first render, loads the manifest, and keeps each
   * visible layer drawn with its current filters.
   *
   * Usage: instantiated by Angular; not called directly. The map is removed when the
   * component is destroyed.
   */
  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const map = L.map(this.container().nativeElement, {
        maxZoom: MAX_ZOOM,
        zoomControl: false,
      }).setView(INITIAL_CENTER, INITIAL_ZOOM);
      this.map.set(map);
      destroyRef.onDestroy(() => map.remove());
    });

    this.state.loadManifest();

    // Keeps the landmarks on the map while they're shown.
    effect(() => {
      const map = this.map();
      if (map && this.landmarksShown()) {
        this.landmarks.addTo(map);
      } else {
        this.landmarks.remove();
      }
    });

    // Reruns when the map is created, the manifest loads, a layer's filters change, or
    // the user retries after an error.
    effect((onCleanup) => {
      const map = this.map();
      this.state.reloads();
      if (!map) {
        return;
      }
      const subscriptions = this.state.visibleLayers().map((layer) => this.loadLayer(map, layer));
      onCleanup(() => subscriptions.forEach((subscription) => subscription.unsubscribe()));
    });
  }

  /**
   * Shows the landmarks if they're hidden, or hides them.
   *
   * Usage: bound to the controls' landmark toggle.
   */
  protected toggleLandmarks(): void {
    this.landmarksShown.update((shown) => !shown);
  }

  /**
   * Fits the view to every marker drawn, clear of the panels. Landmarks don't count.
   *
   * Usage: bound to the controls' fit button.
   */
  protected fitAll(): void {
    const map = this.map();
    const bounds = L.latLngBounds([]);
    for (const group of this.drawn.values()) {
      if (group.getLayers().length > 0) {
        bounds.extend(group.getBounds());
      }
    }
    if (map && bounds.isValid()) {
      this.fitTo(map, bounds);
    }
  }

  /**
   * Retries whatever failed: the manifest, or the visible layers.
   *
   * Usage: bound to the error state's Retry button.
   */
  protected retry(): void {
    if (this.state.manifestStatus() === 'error') {
      this.state.loadManifest();
    } else {
      this.state.reload();
    }
  }

  /**
   * Fetches one layer's features with its current filters and draws them.
   *
   * @param map The Leaflet map.
   * @param layer The layer's manifest entry.
   * @return The request's subscription, so a newer request can cancel it.
   */
  private loadLayer(map: L.Map, layer: LayerManifest): Subscription {
    const filters = this.state.filtersFor(layer.id);
    return untracked(() => {
      this.state.setLayerLoad(layer.id, { status: 'loading' });
      return this.api.features(layer.id, filters).subscribe({
        next: (collection) => {
          this.draw(map, layer, collection, filters);
          this.state.setLayerLoad(layer.id, {
            status: 'ready',
            count: collection.features.length,
            mutedCount: collection.features.filter((f) => f.properties.muted === true).length,
            breakdown: layer.breakdown
              ? breakdownCounts(collection.features, layer.breakdown)
              : undefined,
          });
        },
        error: (err: unknown) => {
          // Don't leave markers from an earlier request under the error message.
          this.drawn.get(layer.id)?.remove();
          this.drawn.delete(layer.id);
          this.state.setLayerLoad(layer.id, { status: 'error', error: describeApiError(err) });
        },
      });
    });
  }

  /**
   * Replaces a layer's markers with the given features.
   *
   * While the layer's `style_by` is active, each marker takes its values' colors (a pie
   * for several, gray for none), and its title lists the values' labels, so the
   * coloring doesn't depend on color alone.
   *
   * @param map The Leaflet map.
   * @param layer The layer's manifest entry.
   * @param collection Its features.
   * @param filters The filters the features were requested with.
   */
  private draw(
    map: L.Map,
    layer: LayerManifest,
    collection: FeatureCollection,
    filters: FilterValues,
  ): void {
    this.drawn.get(layer.id)?.remove();
    const style = styleFor(layer.id);
    const palette = isStyleByActive(layer, filters) ? styleByPalette(layer) : null;
    const group = L.featureGroup();
    for (const feature of collection.features) {
      const [lon, lat] = feature.geometry.coordinates;
      const name = String(feature.properties[layer.popup_fields[0]?.key] ?? layer.title);
      let title = name;
      let colors: readonly string[] | undefined;
      if (palette && layer.style_by) {
        const labels = featureEntries(feature, layer, palette).map((entry) => entry.label);
        title = `${name} (${labels.length > 0 ? labels.join(', ') : layer.style_by.fallback_label})`;
        colors = featureColors(feature, layer, palette);
      }
      createMarker([lat, lon], style, { title, colors, muted: feature.properties.muted === true })
        .bindPopup(() => buildPopup(feature, layer))
        .addTo(group);
    }
    group.addTo(map);
    this.drawn.set(layer.id, group);
    this.fitOnce(map, group);
  }

  /**
   * Fits the view to the first features drawn, so the map opens on them, clear of the
   * panels. Later redraws (filter changes) keep the user's view.
   *
   * @param map The Leaflet map.
   * @param group The features just drawn.
   */
  private fitOnce(map: L.Map, group: L.FeatureGroup): void {
    const size = map.getSize();
    if (this.fitted || group.getLayers().length === 0 || size.x === 0 || size.y === 0) {
      return;
    }
    this.fitTo(map, group.getBounds());
    this.fitted = true;
  }

  /**
   * Fits the view to some bounds, padded by the panels' rendered sizes, no closer than
   * `FIT_MAX_ZOOM`.
   *
   * @param map The Leaflet map.
   * @param bounds What to fit.
   */
  private fitTo(map: L.Map, bounds: L.LatLngBounds): void {
    const corners = [
      this.topLeft(),
      this.summary(),
      this.topRight(),
      this.bottomLeft(),
      this.bottomRight(),
    ];
    const panels = corners.flatMap((corner) =>
      [...corner.nativeElement.children].map((panel) => panel.getBoundingClientRect()),
    );
    const padding = fitPadding(
      this.container().nativeElement.getBoundingClientRect(),
      panels,
      FIT_GAP,
    );
    map.fitBounds(bounds, { ...padding, maxZoom: FIT_MAX_ZOOM });
  }
}
