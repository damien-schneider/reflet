import type { WidgetMessage } from "./types";

const MAX_INPUT_HEIGHT = 120;

export interface FocusSnapshot {
  className: string;
  selectionEnd: number | null;
  selectionStart: number | null;
}

/** Remembers which widget control has focus, and its caret, before a re-render. */
export function captureFocus(root: ShadowRoot): FocusSnapshot | null {
  const active = root.activeElement;
  const className = active?.classList[0];
  if (!className) {
    return null;
  }
  const isText =
    active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement;
  return {
    className,
    selectionEnd: isText ? active.selectionEnd : null,
    selectionStart: isText ? active.selectionStart : null,
  };
}

export function restoreFocus(root: ShadowRoot, snapshot: FocusSnapshot): void {
  const element = root.querySelector(`.${snapshot.className}`);
  if (!(element instanceof HTMLElement)) {
    return;
  }
  element.focus({ preventScroll: true });
  // Email inputs report a null selection and throw on setSelectionRange.
  if (
    (element instanceof HTMLTextAreaElement ||
      element instanceof HTMLInputElement) &&
    snapshot.selectionStart !== null
  ) {
    element.setSelectionRange(
      snapshot.selectionStart,
      snapshot.selectionEnd ?? snapshot.selectionStart
    );
  }
}

export function fitToContent(input: HTMLTextAreaElement): void {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, MAX_INPUT_HEIGHT)}px`;
}

/**
 * A polite live region kept outside the re-rendered widget markup, so screen readers
 * hear new replies even though the message list is redrawn on every update.
 */
export function createAnnouncer(root: ShadowRoot): HTMLElement {
  const announcer = document.createElement("div");
  announcer.className = "reflet-sr-only";
  announcer.setAttribute("role", "status");
  announcer.setAttribute("aria-live", "polite");
  root.appendChild(announcer);
  return announcer;
}

/** Announces the latest reply among `added`; the visitor's own messages stay silent. */
export function announceReply(
  announcer: HTMLElement | null,
  added: WidgetMessage[],
  senderName: string
): void {
  const reply = [...added].reverse().find((message) => !message.isOwnMessage);
  if (announcer && reply) {
    announcer.textContent = `${senderName}: ${reply.body}`;
  }
}
