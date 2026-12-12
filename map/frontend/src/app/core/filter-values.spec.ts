/**
 * @fileoverview Unit tests for the filter value helpers (`filter-values.ts`).
 *
 * Usage: `npm test -w map-frontend` from the repo root.
 */

import { isIdList, isTreeValue, treeToken } from './filter-values';

describe('filter value helpers', () => {
  it('tells id lists and tree values apart', () => {
    expect(isIdList([1, 2])).toBe(true);
    expect(isIdList([{ parent: 1 }])).toBe(false);
    expect(isTreeValue([{ parent: 1 }, { parent: 2, child: 7 }])).toBe(true);
    expect(isTreeValue([1, 2])).toBe(false);
  });

  it('treats an empty list as either kind, and anything else as neither', () => {
    expect(isIdList([])).toBe(true);
    expect(isTreeValue([])).toBe(true);
    for (const value of [null, undefined, 3, true]) {
      expect(isIdList(value)).toBe(false);
      expect(isTreeValue(value)).toBe(false);
    }
  });

  it('writes a tree choice as parent or parent:child', () => {
    expect(treeToken({ parent: 1 })).toBe('1');
    expect(treeToken({ parent: 2, child: 7 })).toBe('2:7');
    expect(treeToken({ parent: 2, child: 0 })).toBe('2:0');
  });
});
