/**
 * @fileoverview Unit tests for `fitPadding`.
 *
 * Usage: `npm test -w map-frontend` from the repo root.
 */

import { Box, MAX_INSET, fitPadding } from './fit-padding';

const MAP: Box = { left: 0, top: 0, right: 1200, bottom: 800 };

describe('fitPadding', () => {
  it('is just the gap with no panels', () => {
    expect(fitPadding(MAP, [], 16)).toEqual({
      paddingTopLeft: [16, 16],
      paddingBottomRight: [16, 16],
    });
  });

  it('a tall menu at the left insets the left, a short legend at the bottom the bottom', () => {
    const menu: Box = { left: 12, top: 12, right: 292, bottom: 500 };
    const legend: Box = { left: 900, top: 700, right: 1188, bottom: 770 };
    expect(fitPadding(MAP, [menu, legend], 16)).toEqual({
      paddingTopLeft: [308, 16],
      paddingBottomRight: [16, 116],
    });
  });

  it('a wide bar along the top insets the top, and a panel at the right the right', () => {
    const bar: Box = { left: 300, top: 12, right: 900, bottom: 80 };
    const chart: Box = { left: 868, top: 12, right: 1188, bottom: 700 };
    const padding = fitPadding(MAP, [bar, chart], 16);
    expect(padding.paddingTopLeft).toEqual([16, 96]);
    expect(padding.paddingBottomRight).toEqual([348, 16]);
  });

  it('skips empty boxes, such as hidden panels', () => {
    const hidden: Box = { left: 0, top: 0, right: 0, bottom: 0 };
    expect(fitPadding(MAP, [hidden], 16).paddingTopLeft).toEqual([16, 16]);
  });

  it('never insets an edge by more than MAX_INSET of the map', () => {
    const huge: Box = { left: 0, top: 0, right: 1100, bottom: 790 };
    const padding = fitPadding(MAP, [huge], 16);
    expect(padding.paddingTopLeft[0]).toBeLessThanOrEqual(1200 * MAX_INSET);
    expect(padding.paddingTopLeft[1]).toBeLessThanOrEqual(800 * MAX_INSET);
  });

  it('measures from the map box, wherever it is on the page', () => {
    const offset: Box = { left: 100, top: 50, right: 1300, bottom: 850 };
    const menu: Box = { left: 112, top: 62, right: 392, bottom: 500 };
    expect(fitPadding(offset, [menu], 16).paddingTopLeft).toEqual([308, 16]);
  });

  it('is just the gap when the map has no size', () => {
    const empty: Box = { left: 0, top: 0, right: 0, bottom: 0 };
    const menu: Box = { left: 0, top: 0, right: 10, bottom: 10 };
    expect(fitPadding(empty, [menu], 16)).toEqual({
      paddingTopLeft: [0, 0],
      paddingBottomRight: [0, 0],
    });
  });
});
