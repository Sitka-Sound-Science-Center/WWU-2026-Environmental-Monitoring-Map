/**
 * @fileoverview Padding for fitting the view, measured from the panels over the map.
 *
 * The marine debris map hard-codes its fit padding and panel offsets, which break when a
 * panel changes size. Here MapView passes the rendered boxes of the panels floating over
 * the map, and each one pushes the matching map edge inward: a panel near the left edge
 * insets the left, and so on. A corner panel insets whichever of its two edges costs less
 * of the map (a tall, narrow filter menu insets the left, a wide, short legend the
 * bottom). No edge takes more than `MAX_INSET` of the map, so features always have room.
 *
 * Usage:
 *   const padding = fitPadding(mapElement.getBoundingClientRect(), panelRects, 12);
 *   map.fitBounds(bounds, { ...padding, maxZoom: 12 });
 */

/** A rectangle in page pixels, like a DOMRect. */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** Leaflet's fitBounds padding options. */
export interface FitPadding {
  readonly paddingTopLeft: [number, number];
  readonly paddingBottomRight: [number, number];
}

/** The most of the map's width or height one edge's inset may take. */
export const MAX_INSET = 0.4;

type Side = 'left' | 'top' | 'right' | 'bottom';

/**
 * Works out the fit padding that keeps features out from under the panels.
 *
 * Usage: `fitPadding(mapRect, [menuRect, legendRect], 12)`
 *
 * @param map The map's box.
 * @param panels The boxes of the panels over it. Empty boxes (hidden panels) are skipped.
 * @param gap Space to keep between features and a panel, and at every edge.
 * @return The padding for `fitBounds`.
 */
export function fitPadding(map: Box, panels: readonly Box[], gap: number): FitPadding {
  const width = map.right - map.left;
  const height = map.bottom - map.top;
  const inset: Record<Side, number> = { left: gap, top: gap, right: gap, bottom: gap };

  for (const panel of panels) {
    if (panel.right <= panel.left || panel.bottom <= panel.top || width <= 0 || height <= 0) {
      continue;
    }
    const fromLeft = panel.right - map.left;
    const fromRight = map.right - panel.left;
    const fromTop = panel.bottom - map.top;
    const fromBottom = map.bottom - panel.top;
    const [across, acrossAmount]: [Side, number] =
      fromLeft <= fromRight ? ['left', fromLeft] : ['right', fromRight];
    const [down, downAmount]: [Side, number] =
      fromTop <= fromBottom ? ['top', fromTop] : ['bottom', fromBottom];
    const [side, amount] =
      acrossAmount / width <= downAmount / height ? [across, acrossAmount] : [down, downAmount];
    inset[side] = Math.max(inset[side], amount + gap);
  }

  const capX = width * MAX_INSET;
  const capY = height * MAX_INSET;
  return {
    paddingTopLeft: [Math.min(inset.left, capX), Math.min(inset.top, capY)],
    paddingBottomRight: [Math.min(inset.right, capX), Math.min(inset.bottom, capY)],
  };
}
