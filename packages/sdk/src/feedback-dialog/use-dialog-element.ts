import type { RefObject } from "react";
import { useEffect } from "react";

function openDialog(dialog: HTMLDialogElement) {
  if (typeof dialog.showModal === "function") {
    dialog.showModal();
    return;
  }
  dialog.open = true;
}

function closeDialog(dialog: HTMLDialogElement) {
  if (typeof dialog.close === "function") {
    dialog.close();
    return;
  }
  dialog.open = false;
}

/** For a dialog that is mounted when it opens and unmounted when it has closed. */
export function useModalDialog(
  dialogRef: RefObject<HTMLDialogElement | null>,
  onDismiss: () => void
) {
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) {
      return;
    }
    openDialog(dialog);
    return () => closeDialog(dialog);
  }, [dialogRef]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    const dismissOnBackdrop = (event: MouseEvent) => {
      if (event.target === dialog) {
        onDismiss();
      }
    };
    dialog.addEventListener("click", dismissOnBackdrop);
    return () => dialog.removeEventListener("click", dismissOnBackdrop);
  }, [dialogRef, onDismiss]);
}

export function useScrollLock() {
  useEffect(() => {
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    const previousGutter = root.style.getPropertyValue("scrollbar-gutter");
    // Only a page that shows a scrollbar needs its room kept.
    if (window.innerWidth > root.clientWidth) {
      root.style.setProperty("scrollbar-gutter", "stable");
    }
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previousOverflow;
      if (previousGutter) {
        root.style.setProperty("scrollbar-gutter", previousGutter);
      } else {
        root.style.removeProperty("scrollbar-gutter");
      }
    };
  }, []);
}
