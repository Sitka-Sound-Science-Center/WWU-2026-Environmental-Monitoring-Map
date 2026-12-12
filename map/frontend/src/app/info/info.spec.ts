/**
 * @fileoverview Unit tests for `Info`: the logo button and the "About this map" modal.
 *
 * Checks the button's accessible name, that the modal says the locations are approximate
 * without giving any distance, holds the status badge, takes focus when opened, keeps Tab
 * inside, closes with Esc, the close button, or a click outside, and returns focus.
 *
 * Usage: `npm test -w map-frontend` from the repo root.
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { MapApi } from '../core/map-api';
import { Info } from './info';

/**
 * Renders the component, attached to the document so focus works.
 *
 * @return The fixture.
 */
async function render(): Promise<ComponentFixture<Info>> {
  TestBed.configureTestingModule({
    imports: [Info],
    providers: [{ provide: MapApi, useValue: { health: () => of({ status: 'ok' }) } }],
  });
  const fixture = TestBed.createComponent(Info);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  return fixture;
}

/**
 * Opens the modal with the logo button.
 *
 * @param fixture The rendered component.
 * @return The logo button and the dialog.
 */
async function open(
  fixture: ComponentFixture<Info>,
): Promise<{ logo: HTMLButtonElement; dialog: HTMLElement }> {
  const element = fixture.nativeElement as HTMLElement;
  const logo = element.querySelector<HTMLButtonElement>('.logo')!;
  logo.click();
  await fixture.whenStable();
  return { logo, dialog: element.querySelector<HTMLElement>('[role="dialog"]')! };
}

/**
 * Sends a keydown from an element, as a user would.
 *
 * @param target Where the key is pressed.
 * @param key The key.
 * @param shiftKey Whether Shift is held.
 * @return The event, to check whether it was cancelled.
 */
function press(target: HTMLElement, key: string, shiftKey = false): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

describe('Info', () => {
  afterEach(() => document.body.replaceChildren());

  it('is a logo button with a visible "About this map" label as its name, closed at first', async () => {
    const fixture = await render();
    const element = fixture.nativeElement as HTMLElement;
    const logo = element.querySelector<HTMLButtonElement>('.logo')!;
    expect(logo.getAttribute('aria-label')).toBeNull();
    expect(logo.querySelector('.logo-label')!.textContent!.trim()).toBe('About this map');
    expect(logo.textContent!.trim()).toBe('About this map'); // the accessible name
    expect(logo.querySelector('img')!.getAttribute('src')).toBe('sssc-logo-144.jpeg');
    expect(logo.querySelector('img')!.getAttribute('alt')).toBe('');
    expect(element.querySelector('[role="dialog"]')).toBeNull();
  });

  it('opens a labelled modal that says locations are approximate, with no distance', async () => {
    const fixture = await render();
    const { dialog } = await open(fixture);

    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const title = document.getElementById(dialog.getAttribute('aria-labelledby')!)!;
    expect(title.textContent).toBe('About this map');
    expect(dialog.textContent).toContain('Locations are approximate');
    expect(dialog.textContent).not.toMatch(/\d+\s*(m|km|meters|metres|miles|ft)\b/i);
    expect(dialog.querySelector('map-status-badge')!.textContent).toContain('backend: ok');
  });

  it('moves focus into the modal and keeps Tab inside it', async () => {
    const fixture = await render();
    const { dialog } = await open(fixture);
    await fixture.whenStable();
    const focusables = [...dialog.querySelectorAll<HTMLElement>('a[href], button')];
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    expect(document.activeElement).toBe(first);

    expect(press(first, 'Tab', true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);
    expect(press(last, 'Tab').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
    expect(press(first, 'Tab').defaultPrevented).toBe(false);
    expect(press(first, 'a').defaultPrevented).toBe(false);
  });

  it('closes with Esc and returns focus to the logo', async () => {
    const fixture = await render();
    const { logo, dialog } = await open(fixture);

    press(dialog.querySelector('button')!, 'Escape');
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(logo);
  });

  it('closes with the close button, or a click outside the box but not inside', async () => {
    const fixture = await render();
    const element = fixture.nativeElement as HTMLElement;
    let { dialog } = await open(fixture);

    dialog.querySelector('p')!.click();
    await fixture.whenStable();
    expect(element.querySelector('[role="dialog"]')).not.toBeNull();

    element.querySelector<HTMLElement>('.overlay')!.click();
    await fixture.whenStable();
    expect(element.querySelector('[role="dialog"]')).toBeNull();

    ({ dialog } = await open(fixture));
    dialog.querySelector<HTMLButtonElement>('.close')!.click();
    await fixture.whenStable();
    expect(element.querySelector('[role="dialog"]')).toBeNull();
  });
});
