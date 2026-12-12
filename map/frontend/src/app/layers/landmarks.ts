/**
 * @fileoverview Fixed landmarks drawn on the map, such as the Sitka Sound Science Center.
 *
 * Landmarks aren't monitoring data. They're a few public places that orient the map, so
 * they're code constants here rather than a backend layer, and they aren't masked: a
 * landmark's location is its public address. Don't put stations or anything sensitive
 * here. Those come from the backend, masked (see docs/map/README.md, "Location masking").
 *
 * A landmark is a keyboard-focusable, slightly translucent marker showing its image, drawn
 * above the station markers, with a popup built from DOM nodes (its name, a sentence, and a link). Every
 * value is a constant, and the image is served from the site (`public/`), so the CSP's
 * `img-src 'self'` covers it.
 *
 * Usage: `LANDMARKS.forEach((landmark) => createLandmarkMarker(landmark).addTo(map));`
 */

import * as L from 'leaflet';

/** One fixed place on the map. */
export interface Landmark {
  readonly name: string;
  readonly lat: number;
  readonly lon: number;
  /** An image in `public/`, shown as the marker. */
  readonly image: string;
  /** One sentence for the popup. */
  readonly description: string;
  readonly link?: { readonly label: string; readonly url: string };
}

/** The landmarks, drawn when the map opens. */
export const LANDMARKS: readonly Landmark[] = [
  {
    name: 'Sitka Sound Science Center',
    // 834 Lincoln Street, Sitka, on the waterfront east of Crescent Harbor.
    lat: 57.0497,
    lon: -135.3171,
    image: 'sssc-logo-144.jpeg',
    description:
      'Dedicated to increasing awareness and understanding of aquatic, marine and terrestrial ecosystems of coastal Alaska through education and research.',
    link: { label: 'sitkascience.org', url: 'https://sitkascience.org' },
  },
];

/** The marker's size in pixels: the image plus its border. */
export const LANDMARK_SIZE = 84;

/**
 * Above the station markers, including a hovered one (Leaflet's `riseOffset` is 250). The
 * logo is translucent (`styles.scss`), so a station beneath it still shows through.
 */
const LANDMARK_Z_OFFSET = 1000;

/**
 * Builds a landmark's marker and popup.
 *
 * Usage: `createLandmarkMarker(LANDMARKS[0]).addTo(map)`
 *
 * @param landmark The landmark.
 * @return A Leaflet marker, not yet added to a map.
 */
export function createLandmarkMarker(landmark: Landmark): L.Marker {
  const inner = LANDMARK_SIZE - 6;
  return L.marker([landmark.lat, landmark.lon], {
    icon: L.divIcon({
      className: 'map-landmark',
      html: `<img src="${landmark.image}" alt="" width="${inner}" height="${inner}">`,
      iconSize: [LANDMARK_SIZE, LANDMARK_SIZE],
      iconAnchor: [LANDMARK_SIZE / 2, LANDMARK_SIZE / 2],
      popupAnchor: [0, -LANDMARK_SIZE / 2],
    }),
    title: landmark.name,
    alt: landmark.name,
    keyboard: true,
    zIndexOffset: LANDMARK_Z_OFFSET,
  }).bindPopup(() => landmarkPopup(landmark));
}

/**
 * Builds a landmark's popup from DOM nodes: its name as the title, its sentence, and its
 * link.
 *
 * @param landmark The landmark.
 * @return A detached element to pass to `bindPopup`.
 */
export function landmarkPopup(landmark: Landmark): HTMLElement {
  const root = document.createElement('div');
  root.className = 'map-popup';
  const title = document.createElement('h3');
  title.className = 'map-popup__title';
  title.textContent = landmark.name;
  const text = document.createElement('p');
  text.className = 'map-popup__text';
  text.textContent = landmark.description;
  root.append(title, text);
  if (landmark.link) {
    const link = document.createElement('a');
    link.href = landmark.link.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = landmark.link.label;
    root.append(link);
  }
  return root;
}
