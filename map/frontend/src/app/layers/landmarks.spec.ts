/**
 * @fileoverview Unit tests for the fixed landmarks (`landmarks.ts`).
 *
 * Usage: `npm test -w map-frontend` from the repo root.
 */

import * as L from 'leaflet';
import {
  LANDMARKS,
  LANDMARK_SIZE,
  Landmark,
  createLandmarkMarker,
  landmarkPopup,
} from './landmarks';

const PLACE: Landmark = {
  name: 'Test Place',
  lat: 57.05,
  lon: -135.33,
  image: 'test.jpeg',
  description: 'A place.',
  link: { label: 'example.org', url: 'https://example.org' },
};

describe('LANDMARKS', () => {
  it('has the Science Center near Sitka, with the logo', () => {
    const [sssc] = LANDMARKS;
    expect(sssc.name).toBe('Sitka Sound Science Center');
    expect(sssc.image).toBe('sssc-logo-144.jpeg');
    expect(Math.abs(sssc.lat - 57.05)).toBeLessThan(0.02);
    expect(Math.abs(sssc.lon + 135.33)).toBeLessThan(0.03);
  });
});

describe('createLandmarkMarker', () => {
  it('shows the image, named by the landmark, above the station markers', () => {
    const marker = createLandmarkMarker(PLACE);
    const icon = marker.options.icon!.createIcon() as HTMLElement;
    const image = icon.querySelector('img')!;

    expect(icon.classList).toContain('map-landmark');
    expect(image.getAttribute('src')).toBe('test.jpeg');
    expect(image.getAttribute('alt')).toBe('');
    expect(marker.options.title).toBe('Test Place');
    expect(marker.options.keyboard).toBe(true);
    expect(marker.options.zIndexOffset).toBeGreaterThan(0);
    expect(marker.options.icon!.options.iconSize).toEqual([LANDMARK_SIZE, LANDMARK_SIZE]);
    expect(marker.getLatLng()).toEqual(L.latLng(57.05, -135.33));
  });
});

describe('landmarkPopup', () => {
  it('has the name as the title, the sentence, and the link', () => {
    const popup = landmarkPopup(PLACE);
    expect(popup.querySelector('h3')!.textContent).toBe('Test Place');
    expect(popup.querySelector('p')!.textContent).toBe('A place.');
    const link = popup.querySelector('a')!;
    expect(link.href).toBe('https://example.org/');
    expect(link.rel).toBe('noopener noreferrer');
    expect(link.textContent).toBe('example.org');
  });

  it('leaves out the link when there is none, and has no location note', () => {
    const popup = landmarkPopup({ ...PLACE, link: undefined });
    expect(popup.querySelector('a')).toBeNull();
    expect(popup.querySelector('.map-popup__note')).toBeNull();
  });
});
