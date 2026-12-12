/**
 * @fileoverview Chart panel: a donut of the drawn features by the layer's `breakdown`.
 *
 * For each visible layer with a `breakdown` that has drawn features, it shows the
 * breakdown's title ("Station types"), a donut with one slice per value present and the
 * total in the middle, and a list giving each value's color, name and count, so no
 * meaning depends on color alone. It follows the filters, since the counts come from the
 * features drawn.
 *
 * Safety and accessibility: value names come from the database, so the donut is an
 * Angular template, never markup built as a string. Slice paths come from the geometry
 * helper, colors from constants, and names reach the page only through `{{ }}` bindings
 * (including each slice's `<title>`). The SVG is hidden from screen readers. The list is
 * the text version.
 *
 * Usage: `<map-chart-panel />` (MapView places it in the top-right corner).
 */

import { Component, computed, inject } from '@angular/core';
import { MapState } from '../core/map-state';
import { DonutGeometry, DonutSlice, donutSlices } from './breakdown';

/** The donut's size, in SVG user units (the SVG scales to the panel). */
export const DONUT: DonutGeometry = { center: 80, outer: 76, inner: 48 };

/** One layer's chart. */
interface Chart {
  readonly layerId: string;
  readonly title: string;
  /** What the total counts, such as "Stations". */
  readonly totalLabel: string;
  readonly total: number;
  readonly slices: readonly DonutSlice[];
}

/** The chart panel. */
@Component({
  selector: 'map-chart-panel',
  templateUrl: './chart-panel.html',
  styleUrl: './chart-panel.scss',
})
export class ChartPanel {
  private readonly state = inject(MapState);

  /** The donut's size, for the template. */
  protected readonly donut = DONUT;

  /** A chart for each visible layer with a breakdown and at least one feature drawn. */
  protected readonly charts = computed<readonly Chart[]>(() =>
    this.state.visibleLayers().flatMap((layer) => {
      const load = this.state.layerLoads()[layer.id];
      if (!layer.breakdown || load?.status !== 'ready' || !load.count) {
        return [];
      }
      return [
        {
          layerId: layer.id,
          title: layer.breakdown.title,
          totalLabel: layer.title,
          total: load.count,
          slices: donutSlices(layer.breakdown, load.breakdown ?? [], DONUT),
        },
      ];
    }),
  );
}
