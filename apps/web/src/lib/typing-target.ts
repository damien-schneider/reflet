const INPUT_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/** A letter typed in here picks an option or belongs to the dialog. */
const OVERLAY_SELECTOR =
  '[role="menu"], [role="listbox"], [role="dialog"], [role="alertdialog"]';

/** The menu or the dialog that something is in. */
export const overlayAround = (element: Element | null): Element | null =>
  element?.closest(OVERLAY_SELECTOR) ?? null;

/** Nobody has put it anywhere: it is nowhere, or in what is closing. */
export const hasLostFocus = (): boolean =>
  document.activeElement === document.body ||
  overlayAround(document.activeElement) !== null;

const isField = (element: EventTarget | null): boolean =>
  element instanceof HTMLElement &&
  (INPUT_TAGS.has(element.tagName) || element.isContentEditable);

/** Where a key that somebody presses is not for the page. */
const takesKeys = (element: EventTarget | null): boolean =>
  isField(element) ||
  (element instanceof Element && overlayAround(element) !== null);

/** Whoever types on does not wait this long between two keys. */
const PAUSE_MS = 1000;
const SENTENCE_ENDS = new Set(["Enter", "Escape", "Tab"]);

let lastTypedAt = Number.NEGATIVE_INFINITY;
/** Whether the key that is pressed now belongs to a sentence. */
let isInSentence = false;

const endSentence = () => {
  lastTypedAt = Number.NEGATIVE_INFINITY;
};

const followSentence = ({ key, target, timeStamp }: KeyboardEvent) => {
  isInSentence = isField(target) || timeStamp - lastTypedAt < PAUSE_MS;
  if (isInSentence && !SENTENCE_ENDS.has(key)) {
    lastTypedAt = timeStamp;
  } else {
    endSentence();
  }
};

// The first to hear of a key, before anything that asks what it is for.
if (typeof window !== "undefined") {
  window.addEventListener("keydown", followSentence, { capture: true });
  window.addEventListener("pointerdown", endSentence, { capture: true });
}

/**
 * True while keys are words: in a field, a menu or a dialog. It looks at where
 * the key was pressed too, because Escape has already closed the menu by then.
 * A field can go away under somebody who types: the rest is still words.
 */
export const isTyping = ({ defaultPrevented, target }: KeyboardEvent) =>
  defaultPrevented ||
  isInSentence ||
  takesKeys(target) ||
  takesKeys(document.activeElement);
