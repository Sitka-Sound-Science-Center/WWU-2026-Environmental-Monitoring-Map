/**
 * @fileoverview Filter panel: one control per filter in the manifest, for each visible layer.
 *
 * Generic: it renders whatever `FilterDef`s the backend sends and knows no layer or
 * filter by name. Each control floats over the map as its own box, in the top-left
 * corner. A `boolean` is a checkbox (checked means true, unchecked means no filter), a
 * `select` is a dropdown whose "All …" entry ("All projects") is its visible label, with a
 * hidden `<label>` for screen readers, a `multiselect` is a list of
 * checkboxes, and a `tree` is a list of checkboxes, each with a disclosure button that
 * shows its children's checkboxes (the tick rules are in `tree-filter.ts`). An option's
 * `hint` (such as "No stations") follows its label: after a dash in a dropdown, and as a
 * muted tag in a checkbox list. Values go to `MapState`, which makes `MapView` redraw
 * the layer. Below 768px the menu collapses behind a "Filters" button.
 *
 * Usage: `<map-filter-panel />` (MapView places it over the map).
 */

import { Component, computed, inject, signal } from '@angular/core';
import { isIdList, isTreeValue } from '../core/filter-values';
import { MapState } from '../core/map-state';
import {
  FilterChild,
  FilterDef,
  FilterOption,
  FilterValue,
  LayerManifest,
  TreeChoice,
} from '../core/models';
import { TreeState, isChildTicked, toggleChild, toggleParent, treeState } from './tree-filter';

/** Collapsible panel of filter controls, built from the manifest. */
@Component({
  selector: 'map-filter-panel',
  templateUrl: './filter-panel.html',
  styleUrl: './filter-panel.scss',
})
export class FilterPanel {
  private readonly state = inject(MapState);

  /** Ids of the tree options whose children are shown (see `treeNodeId`). */
  private readonly expanded = signal<ReadonlySet<string>>(new Set());

  /** Whether the menu is open on a narrow screen. Wide screens always show it. */
  protected readonly menuOpen = signal(false);

  /** Visible layers that have at least one filter. */
  protected readonly layers = computed(() =>
    this.state.visibleLayers().filter((layer) => layer.filters.length > 0),
  );

  /**
   * Returns a filter's current value.
   *
   * @param layer The layer.
   * @param filter The filter.
   * @return Its value, or null when unset.
   */
  protected valueOf(layer: LayerManifest, filter: FilterDef): FilterValue {
    return this.state.filtersFor(layer.id)[filter.key] ?? null;
  }

  /**
   * Returns a dropdown option's text. A native `<option>` can't hold a styled tag, so
   * the hint follows the label after a dash.
   *
   * @param option The option.
   * @return "Label" or "Label — Hint".
   */
  protected optionText(option: FilterOption): string {
    return option.hint ? `${option.label} — ${option.hint}` : option.label;
  }

  /**
   * Returns a dropdown's "All …" entry, which is also its visible label: "All projects"
   * for a filter labelled "Project".
   *
   * @param filter A select filter.
   * @return "All" and the label in lower case, made plural.
   */
  protected allLabel(filter: FilterDef): string {
    return `All ${plural(filter.label.toLowerCase())}`;
  }

  /**
   * Opens or closes the menu on a narrow screen.
   *
   * Usage: bound to the "Filters" button.
   */
  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  /**
   * Returns a select's current value as the dropdown's string value.
   *
   * @param layer The layer.
   * @param filter A select filter.
   * @return The selected id as a string, or '' for "All".
   */
  protected selectValue(layer: LayerManifest, filter: FilterDef): string {
    const value = this.valueOf(layer, filter);
    return typeof value === 'number' ? String(value) : '';
  }

  /**
   * Whether a multiselect option is ticked.
   *
   * @param layer The layer.
   * @param filter A multiselect filter.
   * @param option One of its options.
   * @return True if the option's value is selected.
   */
  protected isTicked(layer: LayerManifest, filter: FilterDef, option: FilterOption): boolean {
    const value = this.valueOf(layer, filter);
    return isIdList(value) && value.includes(option.value);
  }

  /**
   * Returns a tree filter's choices.
   *
   * @param layer The layer.
   * @param filter A tree filter.
   * @return Its choices, or an empty list when unset.
   */
  protected treeValue(layer: LayerManifest, filter: FilterDef): readonly TreeChoice[] {
    const value = this.valueOf(layer, filter);
    return isTreeValue(value) ? value : [];
  }

  /**
   * Returns a tree option's state, for its checkbox (`all` ticked, `some` partly ticked).
   *
   * @param layer The layer.
   * @param filter A tree filter.
   * @param option One of its options.
   * @return The option's state.
   */
  protected treeStateOf(layer: LayerManifest, filter: FilterDef, option: FilterOption): TreeState {
    return treeState(this.treeValue(layer, filter), option);
  }

  /**
   * Whether a tree option's child shows as ticked.
   *
   * @param layer The layer.
   * @param filter A tree filter.
   * @param option The parent option.
   * @param child One of its children.
   * @return True if the child is included.
   */
  protected isChildTicked(
    layer: LayerManifest,
    filter: FilterDef,
    option: FilterOption,
    child: FilterChild,
  ): boolean {
    return isChildTicked(this.treeValue(layer, filter), option, child);
  }

  /**
   * Returns the element id of a tree option's list of children.
   *
   * @param layer The layer.
   * @param filter A tree filter.
   * @param option One of its options.
   * @return A unique id, such as `stations-station_category-1`.
   */
  protected treeNodeId(layer: LayerManifest, filter: FilterDef, option: FilterOption): string {
    return `${layer.id}-${filter.key}-${option.value}`;
  }

  /**
   * Whether a tree option's children are shown.
   *
   * @param id The option's `treeNodeId`.
   * @return True if expanded.
   */
  protected isExpanded(id: string): boolean {
    return this.expanded().has(id);
  }

  /**
   * Shows or hides a tree option's children.
   *
   * @param id The option's `treeNodeId`.
   */
  protected toggleExpanded(id: string): void {
    this.expanded.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }

  /**
   * Whether any filter on the layer has a value, so "Clear" is worth showing.
   *
   * @param layer The layer.
   * @return True if a filter is set.
   */
  protected hasFilters(layer: LayerManifest): boolean {
    return layer.filters.some((filter) => this.valueOf(layer, filter) !== null);
  }

  /**
   * Handles a dropdown change.
   *
   * @param layer The layer.
   * @param filter The select filter.
   * @param event The change event from the `<select>`.
   */
  protected onSelect(layer: LayerManifest, filter: FilterDef, event: Event): void {
    const raw = (event.target as HTMLSelectElement).value;
    this.state.setFilter(layer.id, filter.key, raw === '' ? null : Number(raw));
  }

  /**
   * Handles ticking or unticking a multiselect option. Values stay in option order.
   *
   * @param layer The layer.
   * @param filter The multiselect filter.
   * @param option The option toggled.
   * @param event The change event from its checkbox.
   */
  protected onTick(
    layer: LayerManifest,
    filter: FilterDef,
    option: FilterOption,
    event: Event,
  ): void {
    const checked = (event.target as HTMLInputElement).checked;
    const ticked = (filter.options ?? [])
      .filter((o) => (o.value === option.value ? checked : this.isTicked(layer, filter, o)))
      .map((o) => o.value);
    this.state.setFilter(layer.id, filter.key, ticked);
  }

  /**
   * Handles ticking or unticking a tree option. Ticking selects all of it and clears its
   * children's ticks, including when it was partly ticked.
   *
   * @param layer The layer.
   * @param filter The tree filter.
   * @param option The option toggled.
   * @param event The change event from its checkbox.
   */
  protected onTreeParent(
    layer: LayerManifest,
    filter: FilterDef,
    option: FilterOption,
    event: Event,
  ): void {
    const checked = (event.target as HTMLInputElement).checked;
    const next = toggleParent(filter.options ?? [], this.treeValue(layer, filter), option, checked);
    this.state.setFilter(layer.id, filter.key, next);
  }

  /**
   * Handles ticking or unticking a tree option's child.
   *
   * @param layer The layer.
   * @param filter The tree filter.
   * @param option The child's parent.
   * @param child The child toggled.
   * @param event The change event from its checkbox.
   */
  protected onTreeChild(
    layer: LayerManifest,
    filter: FilterDef,
    option: FilterOption,
    child: FilterChild,
    event: Event,
  ): void {
    const checked = (event.target as HTMLInputElement).checked;
    const next = toggleChild(
      filter.options ?? [],
      this.treeValue(layer, filter),
      option,
      child,
      checked,
    );
    this.state.setFilter(layer.id, filter.key, next);
  }

  /**
   * Handles a boolean checkbox. Unchecked means no filter, not false.
   *
   * @param layer The layer.
   * @param filter The boolean filter.
   * @param event The change event from the checkbox.
   */
  protected onToggle(layer: LayerManifest, filter: FilterDef, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.state.setFilter(layer.id, filter.key, checked ? true : null);
  }

  /**
   * Clears every filter on a layer.
   *
   * @param layer The layer.
   */
  protected clear(layer: LayerManifest): void {
    this.state.clearFilters(layer.id);
  }
}

/**
 * Makes an English noun plural, for "All …" labels: "project" → "projects", "category"
 * → "categories", "status" → "status".
 *
 * Usage: `plural('organization')` is `'organizations'`.
 *
 * @param noun A lower-case noun or noun phrase.
 * @return It, plural. Phrases ending in "s" are left as they are.
 */
export function plural(noun: string): string {
  if (noun.endsWith('s')) {
    return noun;
  }
  if (/[^aeiou]y$/.test(noun)) {
    return `${noun.slice(0, -1)}ies`;
  }
  return `${noun}s`;
}
