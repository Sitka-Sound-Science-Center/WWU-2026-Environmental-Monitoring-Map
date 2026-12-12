/**
 * @fileoverview Helpers for telling filter values apart, and for a tree choice's query token.
 *
 * `FilterValue` holds two kinds of list: ids (a multiselect) and tree choices. These type
 * guards let code narrow a value to one or the other before using it.
 *
 * Usage:
 *   if (isIdList(value)) { value.includes(3); }
 *   if (isTreeValue(value)) { value.map(treeToken).join(','); }  // "1,2:7"
 */

import { FilterValue, TreeChoice } from './models';

/**
 * Whether a filter value is a list of ids (a multiselect's value).
 *
 * Usage: `isIdList([1, 2])` is true; `isIdList([{ parent: 1 }])` is false.
 *
 * @param value A filter value.
 * @return True for an array of numbers, including an empty one.
 */
export function isIdList(value: FilterValue | undefined): value is readonly number[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'number');
}

/**
 * Whether a filter value is a list of tree choices (a tree filter's value).
 *
 * Usage: `isTreeValue([{ parent: 1 }, { parent: 2, child: 7 }])` is true.
 *
 * @param value A filter value.
 * @return True for an array of choices, including an empty one.
 */
export function isTreeValue(value: FilterValue | undefined): value is readonly TreeChoice[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === 'object' && item !== null && 'parent' in item)
  );
}

/**
 * Returns a tree choice's query token, as the backend parses it.
 *
 * Usage: `treeToken({ parent: 1 })` is `'1'`; `treeToken({ parent: 2, child: 7 })` is `'2:7'`.
 *
 * @param choice A tree choice.
 * @return `parent`, or `parent:child`.
 */
export function treeToken(choice: TreeChoice): string {
  return choice.child === undefined ? `${choice.parent}` : `${choice.parent}:${choice.child}`;
}
