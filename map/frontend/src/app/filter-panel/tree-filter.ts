/**
 * @fileoverview The tick rules for a tree filter, kept apart from the panel's template.
 *
 * Each parent option is in one of three states:
 *   - `none`: nothing ticked, so no choice for it is sent
 *   - `all`: the parent itself is ticked, sent as `{ parent }` (every station of the type)
 *   - `some`: some children are ticked, sent as `{ parent, child }` each (stations of the
 *     type that record one of them). The parent's box shows as partly ticked.
 * Ticking a parent selects all of it and clears its child ticks. Unticking a child of a
 * parent in `all` keeps the others. Ticking every child is the same as ticking the parent,
 * so it becomes `all`. Values always come out in option order, then child order, so the
 * same selection always gives the same query.
 *
 * Usage:
 *   treeState(value, option)                           // 'none' | 'some' | 'all'
 *   const next = toggleParent(options, value, option, true);
 *   const next = toggleChild(options, value, option, child, false);
 */

import { FilterChild, FilterOption, TreeChoice } from '../core/models';

/** Where one parent option stands. */
export type TreeState = 'none' | 'some' | 'all';

/** One parent's selection while a change is worked out. */
interface ParentSelection {
  all: boolean;
  readonly children: Set<number>;
}

/**
 * Returns a parent option's state in a tree value.
 *
 * Usage: `treeState([{ parent: 1, child: 7 }], option)` is `'some'` for option 1.
 *
 * @param value The tree filter's current choices.
 * @param option A parent option.
 * @return `all` if the parent itself is chosen, `some` if only children are, else `none`.
 */
export function treeState(value: readonly TreeChoice[], option: FilterOption): TreeState {
  const mine = value.filter((choice) => choice.parent === option.value);
  if (mine.some((choice) => choice.child === undefined)) {
    return 'all';
  }
  return mine.length > 0 ? 'some' : 'none';
}

/**
 * Whether a child shows as ticked: chosen by itself, or under a fully ticked parent.
 *
 * Usage: `isChildTicked(value, option, child)`
 *
 * @param value The tree filter's current choices.
 * @param option The parent option.
 * @param child One of its children.
 * @return True if the child is included in the selection.
 */
export function isChildTicked(
  value: readonly TreeChoice[],
  option: FilterOption,
  child: FilterChild,
): boolean {
  return value.some(
    (choice) =>
      choice.parent === option.value &&
      (choice.child === undefined || choice.child === child.value),
  );
}

/**
 * Ticks or unticks a parent option.
 *
 * Usage: `toggleParent(filter.options, value, option, true)`
 *
 * @param options Every parent option of the filter, in order.
 * @param value The current choices.
 * @param option The parent changed.
 * @param checked Its new state: true selects all of it, false clears it.
 * @return The new choices, in option order.
 */
export function toggleParent(
  options: readonly FilterOption[],
  value: readonly TreeChoice[],
  option: FilterOption,
  checked: boolean,
): TreeChoice[] {
  const selections = toSelections(value);
  selections.set(option.value, { all: checked, children: new Set() });
  return toChoices(options, selections);
}

/**
 * Ticks or unticks one child.
 *
 * Usage: `toggleChild(filter.options, value, option, child, true)`
 *
 * @param options Every parent option of the filter, in order.
 * @param value The current choices.
 * @param option The child's parent.
 * @param child The child changed.
 * @param checked Its new state.
 * @return The new choices, in option order. A parent whose children are all ticked
 *     becomes the parent alone.
 */
export function toggleChild(
  options: readonly FilterOption[],
  value: readonly TreeChoice[],
  option: FilterOption,
  child: FilterChild,
  checked: boolean,
): TreeChoice[] {
  const selections = toSelections(value);
  const allChildren = (option.children ?? []).map((c) => c.value);
  const current = selections.get(option.value) ?? { all: false, children: new Set<number>() };
  // A fully ticked parent counts as every child ticked.
  const ticked = current.all ? new Set(allChildren) : new Set(current.children);
  if (checked) {
    ticked.add(child.value);
  } else {
    ticked.delete(child.value);
  }
  const everything = allChildren.length > 0 && allChildren.every((id) => ticked.has(id));
  selections.set(option.value, {
    all: everything,
    children: everything ? new Set() : ticked,
  });
  return toChoices(options, selections);
}

/**
 * Groups choices by parent.
 *
 * @param value The choices.
 * @return Each parent's selection.
 */
function toSelections(value: readonly TreeChoice[]): Map<number, ParentSelection> {
  const selections = new Map<number, ParentSelection>();
  for (const choice of value) {
    const selection = selections.get(choice.parent) ?? { all: false, children: new Set() };
    if (choice.child === undefined) {
      selection.all = true;
    } else {
      selection.children.add(choice.child);
    }
    selections.set(choice.parent, selection);
  }
  return selections;
}

/**
 * Writes selections back out as choices, in option and child order. Choices for parents
 * or children the options don't list are dropped.
 *
 * @param options Every parent option, in order.
 * @param selections Each parent's selection.
 * @return The choices.
 */
function toChoices(
  options: readonly FilterOption[],
  selections: ReadonlyMap<number, ParentSelection>,
): TreeChoice[] {
  const choices: TreeChoice[] = [];
  for (const option of options) {
    const selection = selections.get(option.value);
    if (!selection) {
      continue;
    }
    if (selection.all) {
      choices.push({ parent: option.value });
      continue;
    }
    for (const child of option.children ?? []) {
      if (selection.children.has(child.value)) {
        choices.push({ parent: option.value, child: child.value });
      }
    }
  }
  return choices;
}
