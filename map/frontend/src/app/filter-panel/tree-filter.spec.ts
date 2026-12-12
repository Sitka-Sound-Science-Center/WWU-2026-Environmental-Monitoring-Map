/**
 * @fileoverview Unit tests for the tree filter's tick rules (`tree-filter.ts`).
 *
 * Checks each parent's state, which children show as ticked, and how ticking a parent
 * or a child changes the value: a parent selects all of it, children narrow it, every
 * child ticked becomes the parent, and values stay in option order.
 *
 * Usage: `npm test -w map-frontend` from the repo root.
 */

import { FilterOption, TreeChoice } from '../core/models';
import { isChildTicked, toggleChild, toggleParent, treeState } from './tree-filter';

const WEATHER: FilterOption = {
  value: 1,
  label: 'Weather station',
  children: [
    { value: 10, label: 'Air temperature' },
    { value: 11, label: 'Precipitation' },
    { value: 12, label: 'Wind speed' },
  ],
};
const TIDE: FilterOption = {
  value: 2,
  label: 'Tide gauge',
  children: [{ value: 20, label: 'Water level' }],
};
const BUOY: FilterOption = { value: 3, label: 'Buoy', children: [] };
const OPTIONS = [TIDE, WEATHER, BUOY];

describe('treeState', () => {
  it('is none, some, or all', () => {
    expect(treeState([], WEATHER)).toBe('none');
    expect(treeState([{ parent: 2 }], WEATHER)).toBe('none');
    expect(treeState([{ parent: 1, child: 11 }], WEATHER)).toBe('some');
    expect(treeState([{ parent: 1 }], WEATHER)).toBe('all');
  });
});

describe('isChildTicked', () => {
  it('ticks a child chosen by itself, or every child of a fully ticked parent', () => {
    const [temperature, precipitation] = WEATHER.children!;
    expect(isChildTicked([{ parent: 1, child: 11 }], WEATHER, precipitation)).toBe(true);
    expect(isChildTicked([{ parent: 1, child: 11 }], WEATHER, temperature)).toBe(false);
    expect(isChildTicked([{ parent: 1 }], WEATHER, temperature)).toBe(true);
    expect(isChildTicked([{ parent: 2 }], WEATHER, temperature)).toBe(false);
  });
});

describe('toggleParent', () => {
  it('ticking a parent selects all of it, in option order', () => {
    const value = toggleParent(OPTIONS, [{ parent: 1 }], TIDE, true);
    expect(value).toEqual([{ parent: 2 }, { parent: 1 }]);
  });

  it('ticking a partly ticked parent clears its children and selects all of it', () => {
    const value = toggleParent(OPTIONS, [{ parent: 1, child: 11 }], WEATHER, true);
    expect(value).toEqual([{ parent: 1 }]);
  });

  it('unticking a parent clears it and its children, and leaves the others', () => {
    const start: TreeChoice[] = [{ parent: 2 }, { parent: 1, child: 10 }];
    expect(toggleParent(OPTIONS, start, WEATHER, false)).toEqual([{ parent: 2 }]);
  });

  it('works for a parent with no children', () => {
    expect(toggleParent(OPTIONS, [], BUOY, true)).toEqual([{ parent: 3 }]);
  });
});

describe('toggleChild', () => {
  const [temperature, precipitation, wind] = WEATHER.children!;

  it('ticking children narrows the parent to them, in child order', () => {
    let value = toggleChild(OPTIONS, [], WEATHER, wind, true);
    value = toggleChild(OPTIONS, value, WEATHER, temperature, true);
    expect(value).toEqual([
      { parent: 1, child: 10 },
      { parent: 1, child: 12 },
    ]);
  });

  it('unticking the last child clears the parent', () => {
    const value = toggleChild(OPTIONS, [{ parent: 1, child: 12 }], WEATHER, wind, false);
    expect(value).toEqual([]);
  });

  it('unticking a child of a fully ticked parent keeps the other children', () => {
    const value = toggleChild(OPTIONS, [{ parent: 1 }], WEATHER, precipitation, false);
    expect(value).toEqual([
      { parent: 1, child: 10 },
      { parent: 1, child: 12 },
    ]);
  });

  it('ticking every child is the same as ticking the parent', () => {
    let value = toggleChild(OPTIONS, [], WEATHER, temperature, true);
    value = toggleChild(OPTIONS, value, WEATHER, precipitation, true);
    value = toggleChild(OPTIONS, value, WEATHER, wind, true);
    expect(value).toEqual([{ parent: 1 }]);
    expect(toggleChild(OPTIONS, [], TIDE, TIDE.children![0], true)).toEqual([{ parent: 2 }]);
  });

  it('leaves other parents alone', () => {
    const value = toggleChild(OPTIONS, [{ parent: 2 }], WEATHER, wind, true);
    expect(value).toEqual([{ parent: 2 }, { parent: 1, child: 12 }]);
  });

  it('treats an option without a children key as having none', () => {
    const bare: FilterOption = { value: 4, label: 'Bare' };
    const options = [...OPTIONS, bare];
    expect(toggleParent(options, [], bare, true)).toEqual([{ parent: 4 }]);
    expect(toggleChild(options, [], bare, { value: 40, label: 'Stray' }, true)).toEqual([]);
  });

  it('drops choices the options no longer list', () => {
    const stale: TreeChoice[] = [{ parent: 99 }, { parent: 1, child: 99 }];
    expect(toggleChild(OPTIONS, stale, WEATHER, wind, true)).toEqual([{ parent: 1, child: 12 }]);
  });
});
