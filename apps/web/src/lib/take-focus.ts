const DIALOG = '[role="dialog"], [role="alertdialog"]';

/**
 * A `ref` for what appears where somebody just pressed: a field in the place of
 * a button, the next step of a dialog. A dialog that opens starts at its first
 * control by itself. Focus must stay outside until it has seen where it was,
 * or closing it sends people to the top of the page. Words that are there
 * already are written on from their end.
 */
export const takeFocus = (element: HTMLElement | null): void => {
  if (!element) {
    return;
  }
  if (element instanceof HTMLTextAreaElement) {
    element.setSelectionRange(element.value.length, element.value.length);
  }
  const dialog = element.closest(DIALOG);
  const { activeElement, body } = document;
  const isOpening =
    dialog !== null &&
    activeElement !== body &&
    !dialog.contains(activeElement);
  if (!isOpening) {
    element.focus();
  }
};
