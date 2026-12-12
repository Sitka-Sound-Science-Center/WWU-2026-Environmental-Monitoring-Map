/**
 * @fileoverview Per-layer marker styles: the only layer-specific code in the frontend.
 *
 * Everything about a layer's content comes from the backend manifest. This file only
 * says how its markers look: a base style per layer id, and the palette for a layer's
 * `style_by` values (role colors). A layer without an entry gets `DEFAULT_STYLE` and the
 * brand role palette, so a new backend layer shows up without frontend changes.
 *
 * Usage:
 *   const style = styleFor('stations');
 *   const color = styleByColor('stations', 0, 'Owner');
 */

/** How a layer's markers are drawn. */
export interface LayerStyle {
  /** Fill color of the marker when no `style_by` coloring is active. */
  readonly color: string;
  /** Radius of a single-color marker, in pixels. */
  readonly radius: number;
  /** Radius of a pie marker (several `style_by` values), in pixels. */
  readonly pieRadius: number;
}

/** Summer Yellow: the default marker fill, which stands out on satellite imagery. */
export const SUMMER_YELLOW = '#fcd26f';

/** Used for any layer without its own entry. Sizes from the design review (map 1.6.0). */
export const DEFAULT_STYLE: LayerStyle = { color: SUMMER_YELLOW, radius: 9, pieRadius: 13 };

/**
 * The brand colors `style_by` values take, in this order (RoleID order for roles):
 * Ocean Blue, Summer Yellow, Earth Brown, Rainforest Green, Rusty Red, Tidepool Teal.
 *
 * The order was checked with a color-blindness simulation (Machado matrices for
 * protanopia, deuteranopia and tritanopia, CIE Lab distance) on 2026-11-23. The first
 * three and the fallback gray stay at least ΔE 28 apart under every type. The closest
 * pair is Summer Yellow and Rainforest Green under protanopia (ΔE 11.7), which is why
 * marker titles also name the roles. Aquarium Blue is left out: under protanopia it's
 * ΔE 4.7 from the fallback gray. Don't reorder without repeating the check.
 */
export const BRAND_ROLE_COLORS: readonly string[] = [
  '#284782', // Ocean Blue
  '#fcd26f', // Summer Yellow
  '#a76d4f', // Earth Brown
  '#81c566', // Rainforest Green
  '#eb6f47', // Rusty Red
  '#297a86', // Tidepool Teal
];

/** Color for a feature with none of the `style_by` values (no role with the organization). */
export const FALLBACK_COLOR = '#9E9E9E';

/** Base style overrides by layer id. Stations use the defaults. */
const LAYER_STYLES: Readonly<Record<string, Partial<LayerStyle>>> = {};

/**
 * Fixed colors for particular `style_by` values, by layer id, then by value label (for
 * example a role title). Values not listed take the next palette color. Empty for now:
 * add an entry to pin a role's color, e.g. `stations: { Owner: '#284782' }`.
 */
const STYLE_BY_OVERRIDES: Readonly<Record<string, Readonly<Record<string, string>>>> = {};

/**
 * Returns the color of one `breakdown` value (a chart slice): the brand palette by the
 * value's position in `breakdown.values`, so a value keeps its color as filters change.
 *
 * Usage: `breakdownColor(2)`
 *
 * @param index The value's position in `breakdown.values`.
 * @return A palette color, cycling when there are more values than colors.
 */
export function breakdownColor(index: number): string {
  return BRAND_ROLE_COLORS[index % BRAND_ROLE_COLORS.length];
}

/**
 * Returns a layer's marker style: its overrides on top of the default.
 *
 * Usage: `styleFor('stations').color`
 *
 * @param layerId The layer's id from the manifest.
 * @return The full style.
 */
export function styleFor(layerId: string): LayerStyle {
  return { ...DEFAULT_STYLE, ...LAYER_STYLES[layerId] };
}

/**
 * Returns the color of one `style_by` value.
 *
 * Usage: `styleByColor('stations', 0, 'Owner')`
 *
 * @param layerId The layer's id.
 * @param index The value's position in `style_by.values` (its color order).
 * @param label The value's label, checked against the layer's overrides.
 * @return An override if one is set, otherwise the palette color at `index`, cycling
 *     when there are more values than colors.
 */
export function styleByColor(layerId: string, index: number, label: string): string {
  return (
    STYLE_BY_OVERRIDES[layerId]?.[label] ?? BRAND_ROLE_COLORS[index % BRAND_ROLE_COLORS.length]
  );
}
