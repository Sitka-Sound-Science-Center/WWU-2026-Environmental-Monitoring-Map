/**
 * @fileoverview Counting drawn features by a layer's `breakdown`, and turning the counts
 * into donut slices.
 *
 * `MapView` counts each layer's features when it draws them (`breakdownCounts`) and keeps
 * the counts in `MapState`. The chart panel turns them into slices (`donutSlices`): one per
 * value present, in `breakdown.values` order, then the fallback, each with its share of
 * the ring, a palette color, a label from the manifest, and a count.
 *
 * Usage:
 *   const counts = breakdownCounts(collection.features, layer.breakdown);
 *   const slices = donutSlices(layer.breakdown, counts, DONUT);
 */

import { BreakdownCount } from '../core/map-state';
import { Breakdown, Feature } from '../core/models';
import { FALLBACK_COLOR, breakdownColor } from '../layers/registry';
import { FULL_TURN, ringSegmentPath } from '../layers/svg-slices';

/** The donut's size, in SVG user units. */
export interface DonutGeometry {
  /** The center's x and y (the SVG is square). */
  readonly center: number;
  readonly outer: number;
  readonly inner: number;
}

/** One slice of the donut, and one row of the list under it. */
export interface DonutSlice {
  /** Unique within the chart: the value's id, or `fallback`. */
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly color: string;
  /** SVG path data for the slice. */
  readonly path: string;
}

/**
 * Counts features by the value of the breakdown's property.
 *
 * Usage: `breakdownCounts(collection.features, layer.breakdown)`
 *
 * @param features The features drawn.
 * @param breakdown The layer's breakdown.
 * @return One count per value present, in order of first appearance. Anything that isn't
 *     a number counts as null.
 */
export function breakdownCounts(
  features: readonly Feature[],
  breakdown: Breakdown,
): BreakdownCount[] {
  const counts = new Map<number | null, number>();
  for (const feature of features) {
    const raw = feature.properties[breakdown.property];
    const value = typeof raw === 'number' ? raw : null;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts].map(([value, count]) => ({ value, count }));
}

/**
 * Builds the donut's slices from the counts.
 *
 * Usage: `donutSlices(layer.breakdown, load.breakdown ?? [], { center: 80, outer: 76, inner: 48 })`
 *
 * @param breakdown The layer's breakdown, for labels and color order.
 * @param counts How many features have each value.
 * @param geometry The donut's size.
 * @return The slices, in `breakdown.values` order, then the fallback (null or unlisted
 *     values), leaving out values with no features.
 */
export function donutSlices(
  breakdown: Breakdown,
  counts: readonly BreakdownCount[],
  geometry: DonutGeometry,
): DonutSlice[] {
  const byValue = new Map(counts.map(({ value, count }) => [value, count]));
  const listed = new Set(breakdown.values.map(({ value }) => value));
  const rows = breakdown.values.map((value, index) => ({
    key: String(value.value),
    label: value.label,
    count: byValue.get(value.value) ?? 0,
    color: breakdownColor(index),
  }));
  const fallback = counts
    .filter(({ value }) => value === null || !listed.has(value))
    .reduce((sum, { count }) => sum + count, 0);
  rows.push({
    key: 'fallback',
    label: breakdown.fallback_label,
    count: fallback,
    color: FALLBACK_COLOR,
  });

  const present = rows.filter((row) => row.count > 0);
  const total = present.reduce((sum, row) => sum + row.count, 0);
  const { center, outer, inner } = geometry;
  let start = 0;
  return present.map((row) => {
    const end = start + (row.count / total) * FULL_TURN;
    const slice = { ...row, path: ringSegmentPath(center, center, outer, inner, start, end) };
    start = end;
    return slice;
  });
}
