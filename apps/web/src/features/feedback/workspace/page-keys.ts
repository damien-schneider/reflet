const POPUP = '[role="menu"], [role="dialog"], [role="alertdialog"]';

/** A letter typed in a menu or a dialog belongs to it. */
export const isInPopup = (event: KeyboardEvent): boolean =>
  event.defaultPrevented ||
  (event.target instanceof Element && event.target.closest(POPUP) !== null);

/** For single letters that act on the page: never while somebody types. */
export const PAGE_KEYS = {
  ignoreEventWhen: isInPopup,
  preventDefault: true,
} as const;
