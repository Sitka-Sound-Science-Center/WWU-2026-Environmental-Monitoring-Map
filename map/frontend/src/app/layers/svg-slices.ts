/**
 * @fileoverview SVG path geometry for pie slices and donut segments.
 *
 * Shared by the pie markers (`markers.ts`) and the station types donut
 * (`summary/chart-panel`). Angles are in radians, measured clockwise from 12 o'clock, so
 * slices start at the top and go clockwise. The output is path data only (numbers and
 * SVG commands), never markup, so it's safe to bind to `[attr.d]`.
 *
 * Usage:
 *   sectorPath(15, 15, 13, 0, Math.PI)               // the right half of a pie
 *   ringSegmentPath(80, 80, 70, 44, 0, Math.PI / 2)  // a quarter of a donut
 */

/** A full turn, in radians. */
export const FULL_TURN = 2 * Math.PI;

/**
 * Returns the point on a circle at an angle, as "x y" rounded to 2 decimals.
 *
 * @param cx The center's x.
 * @param cy The center's y.
 * @param radius The radius.
 * @param angle Radians clockwise from 12 o'clock.
 * @return The point, for path data.
 */
function point(cx: number, cy: number, radius: number, angle: number): string {
  return `${round(cx + radius * Math.sin(angle))} ${round(cy - radius * Math.cos(angle))}`;
}

/**
 * Draws a pie slice from the center out, between two angles.
 *
 * Usage: `sectorPath(15, 15, 13, 0, Math.PI / 2)` (the top-right quarter)
 *
 * @param cx The center's x.
 * @param cy The center's y.
 * @param radius The radius.
 * @param start Where the slice starts.
 * @param end Where it ends, after `start`, less than a full turn after it.
 * @return Path data.
 */
export function sectorPath(
  cx: number,
  cy: number,
  radius: number,
  start: number,
  end: number,
): string {
  const largeArc = end - start > Math.PI ? 1 : 0;
  return (
    `M ${cx} ${cy} L ${point(cx, cy, radius, start)} ` +
    `A ${radius} ${radius} 0 ${largeArc} 1 ${point(cx, cy, radius, end)} Z`
  );
}

/**
 * Draws a segment of a donut (a ring) between two angles. A full turn draws the whole
 * ring, as two half arcs with the hole cut out (use `fill-rule="evenodd"`).
 *
 * Usage: `ringSegmentPath(80, 80, 70, 44, 0, Math.PI)` (the right half of the ring)
 *
 * @param cx The center's x.
 * @param cy The center's y.
 * @param outer The outer radius.
 * @param inner The inner radius (the hole).
 * @param start Where the segment starts.
 * @param end Where it ends, after `start`, at most a full turn after it.
 * @return Path data.
 */
export function ringSegmentPath(
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  start: number,
  end: number,
): string {
  if (end - start >= FULL_TURN - 1e-9) {
    const top = (radius: number) => point(cx, cy, radius, 0);
    const bottom = (radius: number) => point(cx, cy, radius, Math.PI);
    return (
      `M ${top(outer)} A ${outer} ${outer} 0 1 1 ${bottom(outer)} ` +
      `A ${outer} ${outer} 0 1 1 ${top(outer)} Z ` +
      `M ${top(inner)} A ${inner} ${inner} 0 1 0 ${bottom(inner)} ` +
      `A ${inner} ${inner} 0 1 0 ${top(inner)} Z`
    );
  }
  const largeArc = end - start > Math.PI ? 1 : 0;
  return (
    `M ${point(cx, cy, outer, start)} ` +
    `A ${outer} ${outer} 0 ${largeArc} 1 ${point(cx, cy, outer, end)} ` +
    `L ${point(cx, cy, inner, end)} ` +
    `A ${inner} ${inner} 0 ${largeArc} 0 ${point(cx, cy, inner, start)} Z`
  );
}

/**
 * Rounds a coordinate to 2 decimal places, to keep the path data short.
 *
 * @param value A coordinate.
 * @return The rounded value (no "-0").
 */
function round(value: number): number {
  return Math.round(value * 100) / 100 + 0;
}
