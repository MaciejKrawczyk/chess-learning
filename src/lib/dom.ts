// Small DOM helpers (browser only).

/** Where a followed item is placed in its scroll box: one third from the top. */
const SCROLL_ANCHOR = 0.33;

/**
 * Scrolls `box` (never the page) so the element marked `data-ply="<ply>"` is visible.
 * Does nothing if it is already visible or not found. `box` must be `position: relative`.
 */
export function keepPlyInView(box: HTMLElement | null, ply: number): void {
  const item = box?.querySelector<HTMLElement>(`[data-ply="${String(ply)}"]`) ?? null;
  if (box === null || item === null) {
    return;
  }
  const isAbove = item.offsetTop < box.scrollTop;
  const isBelow = item.offsetTop + item.offsetHeight > box.scrollTop + box.clientHeight;
  if (isAbove || isBelow) {
    box.scrollTo({ top: item.offsetTop - box.clientHeight * SCROLL_ANCHOR, behavior: 'smooth' });
  }
}

/** Elements whose own keyboard handling must win over the app's shortcuts. */
const KEYBOARD_OWNERS = 'input, select, textarea, [role="tablist"], [role="listbox"]';

/** True if a key event belongs to a form control or tab list, not to the app's shortcuts. */
export function isOwnedKeyEvent(event: KeyboardEvent): boolean {
  return event.target instanceof Element && event.target.closest(KEYBOARD_OWNERS) !== null;
}

/**
 * Removes focus after a mouse click (e.g. on a tab), so arrow keys go back to the
 * app's shortcuts instead of moving between tabs. Keyboard users keep normal focus.
 */
export function releaseFocusAfterClick(event: MouseEvent): void {
  const isMouseClick = event.detail > 0;
  if (isMouseClick && document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

/** Smoothly scrolls `box` (never the page) so its child matching `selector` is at the top. */
export function scrollChildToTop(box: HTMLElement | null, selector: string): void {
  const child = box?.querySelector<HTMLElement>(selector) ?? null;
  if (box !== null) {
    box.scrollTo({ top: child === null ? 0 : child.offsetTop, behavior: 'smooth' });
  }
}
