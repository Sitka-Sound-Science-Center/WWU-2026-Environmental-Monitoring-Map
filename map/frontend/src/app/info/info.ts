/**
 * @fileoverview The SSSC logo button and the "About this map" modal it opens.
 *
 * The logo sits in the bottom-right corner, labelled "About this map" underneath. The
 * visible label is also the button's accessible name, so what people see and what screen
 * readers announce match. The
 * modal says what the map shows, where the data comes from, and who to contact, and holds
 * the backend status badge. Its text is fixed in the template, never loaded from the API.
 * It says the locations are approximate without giving the offset range, so it doesn't
 * narrow the search area.
 *
 * Keyboard and focus: opening moves focus to the modal's close button. Tab and Shift+Tab
 * stay inside the modal. Esc, the close button, or a click outside the box closes it, and
 * focus returns to the logo button.
 *
 * Usage: `<map-info />` (MapView places it).
 */

import {
  Component,
  ElementRef,
  afterNextRender,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { StatusBadge } from '../status-badge/status-badge';

/** Elements a keyboard user can reach with Tab. */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]';

/** Logo button and info modal. */
@Component({
  selector: 'map-info',
  imports: [StatusBadge],
  templateUrl: './info.html',
  styleUrl: './info.scss',
})
export class Info {
  private readonly injector = inject(Injector);
  private readonly opener = viewChild.required<ElementRef<HTMLButtonElement>>('opener');
  private readonly dialog = viewChild<ElementRef<HTMLElement>>('dialog');

  /** Whether the modal is open. */
  protected readonly isOpen = signal(false);

  /**
   * Opens the modal and moves focus into it.
   *
   * Usage: bound to the logo button.
   */
  protected open(): void {
    this.isOpen.set(true);
    afterNextRender(() => this.focusables()[0]?.focus(), { injector: this.injector });
  }

  /**
   * Closes the modal and returns focus to the logo button.
   *
   * Usage: bound to the close button; also called on Esc and outside clicks.
   */
  protected close(): void {
    this.isOpen.set(false);
    this.opener().nativeElement.focus();
  }

  /**
   * Closes the modal when the click lands on the dimmed overlay, not inside the box.
   *
   * @param event The click.
   */
  protected onOverlayClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  /**
   * Handles Esc (close) and keeps Tab inside the modal.
   *
   * @param event A keydown inside the modal (it bubbles up to the overlay).
   */
  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }
    if (event.key !== 'Tab') {
      return;
    }
    const focusables = this.focusables();
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /**
   * Lists the modal's focusable elements, in order.
   *
   * @return The elements, or an empty list while it's closed.
   */
  private focusables(): HTMLElement[] {
    const dialog = this.dialog()?.nativeElement;
    return dialog ? [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)] : [];
  }
}
