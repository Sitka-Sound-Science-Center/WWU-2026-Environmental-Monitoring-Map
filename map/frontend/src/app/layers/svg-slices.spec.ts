/**
 * @fileoverview Unit tests for the SVG slice geometry (`svg-slices.ts`).
 *
 * Usage: `npm test -w map-frontend` from the repo root.
 */

import { FULL_TURN, ringSegmentPath, sectorPath } from './svg-slices';

describe('sectorPath', () => {
  it('draws a quarter from 12 to 3 o’clock, from the center out', () => {
    expect(sectorPath(10, 10, 10, 0, FULL_TURN / 4)).toBe('M 10 10 L 10 0 A 10 10 0 0 1 20 10 Z');
  });

  it('uses the large arc for more than half a turn', () => {
    expect(sectorPath(10, 10, 10, 0, (3 * FULL_TURN) / 4)).toContain('A 10 10 0 1 1 0 10');
  });
});

describe('ringSegmentPath', () => {
  it('draws a quarter of a ring: outer arc, line in, inner arc back', () => {
    expect(ringSegmentPath(10, 10, 10, 5, 0, FULL_TURN / 4)).toBe(
      'M 10 0 A 10 10 0 0 1 20 10 L 15 10 A 5 5 0 0 0 10 5 Z',
    );
  });

  it('draws a full turn as the whole ring with the hole cut out', () => {
    const path = ringSegmentPath(10, 10, 10, 5, 0, FULL_TURN);
    expect(path).toBe(
      'M 10 0 A 10 10 0 1 1 10 20 A 10 10 0 1 1 10 0 Z ' +
        'M 10 5 A 5 5 0 1 0 10 15 A 5 5 0 1 0 10 5 Z',
    );
  });

  it('uses the large arc for more than half a turn', () => {
    expect(ringSegmentPath(10, 10, 10, 5, 0, (3 * FULL_TURN) / 4)).toContain('A 10 10 0 1 1');
  });
});
