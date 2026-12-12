/**
 * @fileoverview Unit tests for counting features by a breakdown and building donut slices.
 *
 * Usage: `npm test -w map-frontend` from the repo root.
 */

import { Breakdown, Feature } from '../core/models';
import { BRAND_ROLE_COLORS, FALLBACK_COLOR } from '../layers/registry';
import { breakdownCounts, donutSlices } from './breakdown';

const BREAKDOWN: Breakdown = {
  property: 'station_type',
  title: 'Station types',
  values: [
    { value: 2, label: 'Tide gauge' },
    { value: 1, label: 'Weather station' },
    { value: 5, label: 'Buoy' },
  ],
  fallback_label: 'No station type',
};
const GEOMETRY = { center: 80, outer: 76, inner: 48 };

/**
 * Builds a feature with a station type.
 *
 * @param id The feature id.
 * @param type Its station_type property.
 * @return The feature.
 */
function feature(id: number, type: unknown): Feature {
  return {
    type: 'Feature',
    id,
    geometry: { type: 'Point', coordinates: [-135, 57] },
    properties: { station_type: type },
  };
}

describe('breakdownCounts', () => {
  it('counts features by value, in order of first appearance, with null for the rest', () => {
    const features = [feature(1, 1), feature(2, 2), feature(3, 1), feature(4, null)];
    expect(breakdownCounts([...features, feature(5, 'x')], BREAKDOWN)).toEqual([
      { value: 1, count: 2 },
      { value: 2, count: 1 },
      { value: null, count: 2 },
    ]);
  });

  it('is empty for no features', () => {
    expect(breakdownCounts([], BREAKDOWN)).toEqual([]);
  });
});

describe('donutSlices', () => {
  it('gives a slice per value present, in values order, then the fallback', () => {
    const slices = donutSlices(
      BREAKDOWN,
      [
        { value: 1, count: 3 },
        { value: null, count: 1 },
        { value: 99, count: 1 },
        { value: 2, count: 1 },
      ],
      GEOMETRY,
    );
    expect(slices.map(({ key, label, count, color }) => ({ key, label, count, color }))).toEqual([
      { key: '2', label: 'Tide gauge', count: 1, color: BRAND_ROLE_COLORS[0] },
      { key: '1', label: 'Weather station', count: 3, color: BRAND_ROLE_COLORS[1] },
      { key: 'fallback', label: 'No station type', count: 2, color: FALLBACK_COLOR },
    ]);
  });

  it('keeps each value’s color when others are filtered out', () => {
    const [buoy] = donutSlices(BREAKDOWN, [{ value: 5, count: 4 }], GEOMETRY);
    expect(buoy.color).toBe(BRAND_ROLE_COLORS[2]);
  });

  it('draws one value as the whole ring', () => {
    const [only] = donutSlices(BREAKDOWN, [{ value: 1, count: 4 }], GEOMETRY);
    expect(only.path).toBe(
      'M 80 4 A 76 76 0 1 1 80 156 A 76 76 0 1 1 80 4 Z ' +
        'M 80 32 A 48 48 0 1 0 80 128 A 48 48 0 1 0 80 32 Z',
    );
  });

  it('splits the ring by share: two equal values are two halves', () => {
    const slices = donutSlices(
      BREAKDOWN,
      [
        { value: 2, count: 2 },
        { value: 1, count: 2 },
      ],
      GEOMETRY,
    );
    expect(slices[0].path).toBe('M 80 4 A 76 76 0 0 1 80 156 L 80 128 A 48 48 0 0 0 80 32 Z');
    expect(slices[1].path).toBe('M 80 156 A 76 76 0 0 1 80 4 L 80 32 A 48 48 0 0 0 80 128 Z');
  });

  it('is empty with no counts', () => {
    expect(donutSlices(BREAKDOWN, [], GEOMETRY)).toEqual([]);
  });
});
