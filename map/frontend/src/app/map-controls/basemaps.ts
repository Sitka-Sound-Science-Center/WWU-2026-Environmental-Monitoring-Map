/**
 * @fileoverview The map's two basemaps, as code constants.
 *
 * Satellite (Esri World Imagery) is shown first, as on the marine debris map, and the
 * toggle switches to OpenStreetMap. Both hosts are in the map site's Content-Security-Policy
 * `img-src` in render.yaml. A new basemap host must be added there in the same commit.
 * Attributions are fixed HTML strings that Leaflet renders as given, so they never hold data.
 *
 * Usage: `BASEMAPS[0]` is the one shown first.
 */

/** One basemap the toggle can show. */
export interface Basemap {
  /** Shown in the toggle, as "Switch to <name>". */
  readonly name: string;
  /** Leaflet tile URL template. Note Esri's `{z}/{y}/{x}` order. */
  readonly url: string;
  /** Leaflet attribution HTML, a constant. */
  readonly attribution: string;
}

/** The basemaps, in toggle order. The first is shown when the map opens. */
export const BASEMAPS: readonly Basemap[] = [
  {
    name: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, ' +
      'Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
  },
  {
    name: 'Street map',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
];
