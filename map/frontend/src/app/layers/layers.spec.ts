/**
 * @fileoverview Unit tests for the layer presentation helpers: styles, markers, popups.
 *
 * Checks the default style and the brand role palette's order, that markers draw the
 * style's color with a Deep Ink outline, are bigger as pies, and grey out when muted, and
 * that popups show the first field as the title and the rest as text (never as markup),
 * followed by the location note.
 *
 * Usage: `npm test -w map-frontend` from the repo root.
 */

import * as L from 'leaflet';
import { Feature, LayerManifest } from '../core/models';
import { MUTED_OPACITY, MUTED_OUTLINE_COLOR, OUTLINE_COLOR, createMarker } from './markers';
import { buildPopup } from './popup';
import { BRAND_ROLE_COLORS, DEFAULT_STYLE, SUMMER_YELLOW, styleFor } from './registry';

const LAYER: LayerManifest = {
  id: 'stations',
  title: 'Stations',
  default_visible: true,
  location_note: 'Approximate location',
  popup_fields: [
    { key: 'name', label: 'Station' },
    { key: 'code', label: 'Code' },
    { key: 'active', label: 'Active' },
  ],
  filters: [],
};

/**
 * Builds a station feature.
 *
 * @param properties Its properties.
 * @return The feature.
 */
function feature(properties: Feature['properties']): Feature {
  return {
    type: 'Feature',
    id: 1,
    geometry: { type: 'Point', coordinates: [-135.3341, 57.0511] },
    properties,
  };
}

/**
 * Renders a marker's icon element, as Leaflet would add it to the map.
 *
 * @param marker The marker.
 * @return The icon's root element.
 */
function iconElement(marker: L.Marker): HTMLElement {
  return marker.options.icon!.createIcon() as HTMLElement;
}

describe('styleFor', () => {
  it('gives an unknown layer the default style', () => {
    expect(styleFor('something-new')).toEqual(DEFAULT_STYLE);
  });

  it('draws stations as Summer Yellow markers, radius 9, and pies at radius 13', () => {
    expect(styleFor('stations')).toEqual({ color: SUMMER_YELLOW, radius: 9, pieRadius: 13 });
  });
});

describe('BRAND_ROLE_COLORS', () => {
  it('keeps the order checked for color blindness', () => {
    // Ocean Blue, Summer Yellow, Earth Brown, Rainforest Green, Rusty Red, Tidepool Teal.
    // Reordering needs the simulation repeated (see registry.ts).
    expect(BRAND_ROLE_COLORS).toEqual([
      '#284782',
      '#fcd26f',
      '#a76d4f',
      '#81c566',
      '#eb6f47',
      '#297a86',
    ]);
  });
});

describe('createMarker', () => {
  const style = { color: '#123456', radius: 9, pieRadius: 13 };

  it('draws a circle in the layer color with a Deep Ink outline', () => {
    const marker = createMarker([57.05, -135.33], style, { title: 'Test Station 1' });
    const circle = iconElement(marker).querySelector('circle')!;
    expect(circle.getAttribute('fill')).toBe('#123456');
    expect(circle.getAttribute('stroke')).toBe(OUTLINE_COLOR);
    expect(OUTLINE_COLOR).toBe('#0a343a');
    expect(circle.getAttribute('r')).toBe('9');
    expect(marker.options.icon!.options.iconSize).toEqual([22, 22]);
    expect(marker.options.icon!.options.iconAnchor).toEqual([11, 11]);
    expect(iconElement(marker).classList).not.toContain('map-marker--muted');
  });

  it('greys out a muted marker but keeps its color', () => {
    const marker = createMarker([57.05, -135.33], style, { title: 'Inactive', muted: true });
    const icon = iconElement(marker);
    const svg = icon.querySelector('svg')!;
    expect(icon.classList).toContain('map-marker--muted');
    expect(svg.getAttribute('opacity')).toBe(String(MUTED_OPACITY));
    expect(svg.querySelector('circle')!.getAttribute('stroke')).toBe(MUTED_OUTLINE_COLOR);
    expect(svg.querySelector('circle')!.getAttribute('fill')).toBe('#123456');
  });

  it('fills a single given color as a solid circle', () => {
    const marker = createMarker([57.05, -135.33], style, { title: 'A', colors: ['#E69F00'] });
    const icon = iconElement(marker);
    expect(icon.querySelectorAll('path').length).toBe(0);
    expect(icon.querySelector('circle')!.getAttribute('fill')).toBe('#E69F00');
  });

  it('draws a bigger pie with one slice per color, white lines between, inside an outline', () => {
    const colors = ['#E69F00', '#56B4E9', '#009E73'];
    const marker = createMarker([57.05, -135.33], style, { title: 'A', colors });
    const icon = iconElement(marker);
    const slices = [...icon.querySelectorAll('path')];
    expect(slices.map((p) => p.getAttribute('fill'))).toEqual(colors);
    expect(slices.every((p) => p.getAttribute('stroke') === '#ffffff')).toBe(true);
    const ring = icon.querySelector('circle')!;
    expect(ring.getAttribute('fill')).toBe('none');
    expect(ring.getAttribute('stroke')).toBe(OUTLINE_COLOR);
    expect(ring.getAttribute('r')).toBe('13');
    expect(marker.options.icon!.options.iconSize).toEqual([30, 30]);
    expect(marker.options.icon!.options.popupAnchor).toEqual([0, -15]);
  });

  it('keeps a muted pie colored but greyed out', () => {
    const colors = ['#E69F00', '#56B4E9'];
    const icon = iconElement(
      createMarker([57.05, -135.33], style, { title: 'A', colors, muted: true }),
    );
    expect([...icon.querySelectorAll('path')].map((p) => p.getAttribute('fill'))).toEqual(colors);
    expect(icon.querySelector('svg')!.getAttribute('opacity')).toBe(String(MUTED_OPACITY));
    expect(icon.querySelector('circle')!.getAttribute('stroke')).toBe(MUTED_OUTLINE_COLOR);
  });

  it('falls back to the layer color when given no colors', () => {
    const icon = iconElement(createMarker([57.05, -135.33], style, { title: 'A', colors: [] }));
    expect(icon.querySelector('circle')!.getAttribute('fill')).toBe('#123456');
  });

  it('is keyboard-accessible and named by its title', () => {
    const marker = createMarker([57.05, -135.33], style, { title: 'Test Station 1' });
    expect(marker.options.keyboard).toBe(true);
    expect(marker.options.title).toBe('Test Station 1');
    expect(marker.getLatLng()).toEqual(L.latLng(57.05, -135.33));
  });

  it('never puts the title into the icon markup', () => {
    const title = '<img src=x onerror="alert(1)">';
    const marker = createMarker([57.05, -135.33], style, { title });
    expect(iconElement(marker).querySelector('img')).toBeNull();
    expect(iconElement(marker).innerHTML).not.toContain('onerror');
  });
});

describe('buildPopup', () => {
  it('titles the popup with the first field, then lists the rest, then the note', () => {
    const popup = buildPopup(
      feature({ name: 'Test Station 3', code: 'TS3', active: 'No', muted: true }),
      LAYER,
    );
    expect(popup.querySelector('h3.map-popup__title')!.textContent).toBe('Test Station 3');
    const labels = [...popup.querySelectorAll('dt')].map((el) => el.textContent);
    const values = [...popup.querySelectorAll('dd')].map((el) => el.textContent);
    expect(labels).toEqual(['Code', 'Active']);
    expect(values).toEqual(['TS3', 'No']);
    expect(popup.querySelector('.map-popup__note')!.textContent).toBe('Approximate location');
  });

  it('shows a dash for a missing value', () => {
    const popup = buildPopup(feature({ name: 'Test Station 4', active: 'Yes' }), LAYER);
    expect([...popup.querySelectorAll('dd')][0].textContent).toBe('—');
  });

  it('renders values as text, never as markup, title included', () => {
    const name = '<img src=x onerror="alert(1)">Harbor';
    const popup = buildPopup(feature({ name, code: name, active: 'Yes' }), LAYER);
    expect(popup.querySelector('img')).toBeNull();
    expect(popup.querySelector('h3')!.textContent).toBe(name);
    expect(popup.querySelector('dd')!.textContent).toBe(name);
  });

  it('has no title when the layer has no popup fields', () => {
    const popup = buildPopup(feature({ name: 'A' }), { ...LAYER, popup_fields: [] });
    expect(popup.querySelector('h3')).toBeNull();
    expect(popup.querySelectorAll('dt').length).toBe(0);
  });

  it('leaves out the note when the layer has none', () => {
    const popup = buildPopup(feature({ name: 'A' }), { ...LAYER, location_note: undefined });
    expect(popup.querySelector('.map-popup__note')).toBeNull();
  });
});
