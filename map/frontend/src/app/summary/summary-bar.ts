/**
 * @fileoverview Summary bar: how many features each visible layer is drawing.
 *
 * For each visible layer that has loaded, it shows "<TITLE>: n" and, if the layer has a
 * `muted_label`, "<MUTED LABEL>: n" ("STATIONS: 34", "INACTIVE: 6"). The labels come from
 * the manifest and the counts from what `MapState` already tracks, so it follows the
 * filters and knows no layer by name.
 *
 * Usage: `<map-summary-bar />` (MapView places it beside the filter menu).
 */

import { Component, computed, inject } from '@angular/core';
import { MapState } from '../core/map-state';

/** One label and count. */
interface SummaryItem {
  readonly label: string;
  readonly value: number;
}

/** One layer's counts. */
interface SummaryRow {
  readonly layerId: string;
  readonly items: readonly SummaryItem[];
}

/** The summary bar. */
@Component({
  selector: 'map-summary-bar',
  templateUrl: './summary-bar.html',
  styleUrl: './summary-bar.scss',
})
export class SummaryBar {
  private readonly state = inject(MapState);

  /** A row for each visible layer that has loaded. */
  protected readonly rows = computed<readonly SummaryRow[]>(() =>
    this.state.visibleLayers().flatMap((layer) => {
      const load = this.state.layerLoads()[layer.id];
      if (load?.status !== 'ready') {
        return [];
      }
      const items: SummaryItem[] = [{ label: layer.title, value: load.count ?? 0 }];
      if (layer.muted_label) {
        items.push({ label: layer.muted_label, value: load.mutedCount ?? 0 });
      }
      return [{ layerId: layer.id, items }];
    }),
  );
}
