import { within } from "@testing-library/react";

/** The dialog draws itself in a shadow root, where `screen` does not look. */
export function dialogRoot(): HTMLDialogElement {
  const root = document
    .querySelector("body > [data-reflet-feedback]")
    ?.shadowRoot?.querySelector("dialog");
  if (!root) {
    throw new Error("The dialog is not open");
  }
  return root;
}

/** Queries by role and by name, as in `screen`, inside the dialog. */
export const dialog = () => within(dialogRoot());
