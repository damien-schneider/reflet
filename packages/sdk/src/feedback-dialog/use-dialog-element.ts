import type { RefObject } from "react";
import { useEffect } from "react";
import { injectFeedbackStyles } from "../react-feedback-styles";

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

export function useModalDialog(
  open: boolean,
  dialogRef: RefObject<HTMLDialogElement | null>,
  titleInputRef: RefObject<HTMLInputElement | null>
) {
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!(open && dialog) || dialog.open) {
      return;
    }
    openDialog(dialog);
    titleInputRef.current?.focus();
    return () => closeDialog(dialog);
  }, [open, dialogRef, titleInputRef]);
}

export function useBackdropDismiss(
  open: boolean,
  dialogRef: RefObject<HTMLDialogElement | null>,
  onDismiss: () => void
) {
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!(open && dialog)) {
      return;
    }
    const dismiss = (event: MouseEvent) => {
      if (event.target === dialog) {
        onDismiss();
      }
    };
    dialog.addEventListener("click", dismiss);
    return () => dialog.removeEventListener("click", dismiss);
  }, [open, dialogRef, onDismiss]);
}

export function useScrollLock(open: boolean) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    const previousGutter = root.style.getPropertyValue("scrollbar-gutter");
    root.style.setProperty("scrollbar-gutter", "stable");
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previousOverflow;
      if (previousGutter) {
        root.style.setProperty("scrollbar-gutter", previousGutter);
      } else {
        root.style.removeProperty("scrollbar-gutter");
      }
    };
  }, [open]);
}

export function usePrimaryColor(
  primaryColor: string | undefined,
  dialogRef: RefObject<HTMLDialogElement | null>
) {
  useEffect(() => {
    injectFeedbackStyles();
  }, []);

  useEffect(() => {
    if (!(primaryColor && dialogRef.current)) {
      return;
    }
    const host = dialogRef.current.closest("[data-reflet-feedback]");
    if (host instanceof HTMLElement) {
      host.style.setProperty("--reflet-primary", primaryColor);
    }
  }, [primaryColor, dialogRef]);
}
