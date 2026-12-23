const INPUT_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/** A letter typed in here picks an option or belongs to the dialog. */
const OVERLAY_SELECTOR =
  '[role="menu"], [role="listbox"], [role="dialog"], [role="alertdialog"]';

/** Where a key that somebody presses is not for the page. */
const takesKeys = (element: EventTarget | null): boolean =>
  element instanceof Element &&
  (INPUT_TAGS.has(element.tagName) ||
    element.closest(OVERLAY_SELECTOR) !== null ||
    (element instanceof HTMLElement && element.isContentEditable));

/**
 * True while keys are words: in a field, a menu or a dialog. It looks at where
 * the key was pressed too, because Escape has already closed the menu by then.
 */
export const isTyping = ({ defaultPrevented, target }: KeyboardEvent) =>
  defaultPrevented || takesKeys(target) || takesKeys(document.activeElement);
