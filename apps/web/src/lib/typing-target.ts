const INPUT_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/** A letter typed in here picks an option or belongs to the dialog. */
const OVERLAY_SELECTOR =
  '[role="menu"], [role="listbox"], [role="dialog"], [role="alertdialog"]';

/** True while letters are words: in a field, a menu or a dialog. */
export const isTyping = (): boolean => {
  const { activeElement } = document;
  if (!activeElement) {
    return false;
  }
  return (
    INPUT_TAGS.has(activeElement.tagName) ||
    activeElement.closest(OVERLAY_SELECTOR) !== null ||
    (activeElement instanceof HTMLElement && activeElement.isContentEditable)
  );
};
