import type { FormEvent, KeyboardEvent } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  labelForPeople,
  MAX_SELECTION_COMMENT_LENGTH,
} from "../../core/element-selector";
import type { FeedbackWidgetLabels } from "../../types";
import { CodeIcon, CopyIcon, TargetIcon } from "../icons";
import { isSubmitEnter } from "../keyboard";
import type { VisibleViewport } from "../visible-viewport";
import type { CardSize } from "./picker-placement";
import { noteCardPosition } from "./picker-placement";
import type { AimedElement } from "./use-element-aim";

export interface PickerInspect {
  /** Shown on the note card; Shift+click or Shift+Enter skips the card. */
  label: string;
  onInspect: (element: Element) => void;
}

/** ⌘C on the aimed element, Enter on an empty note, or the note card's button. */
export interface PickerCopy {
  label: string;
  onCopy: (element: Element, note: string) => void;
}

export interface NoteActions {
  copy?: PickerCopy;
  inspect?: PickerInspect;
  onPick: (element: Element, note: string) => void;
}

/** What it is on the page, then what it is in the code. Without a component name, where it stands. */
export function AimedElementName({ aimed }: { aimed: AimedElement }) {
  return (
    <>
      <TargetIcon />
      <strong>{labelForPeople(aimed.label)}</strong>
      {aimed.componentName ? (
        <code>{`<${aimed.componentName}>`}</code>
      ) : (
        aimed.region && <span>{aimed.region}</span>
      )}
    </>
  );
}

/** Measured before paint, so the card never shows in the wrong place first. */
function useCardSize(pinned: AimedElement) {
  const cardRef = useRef<HTMLFormElement>(null);
  const [size, setSize] = useState<CardSize>({ height: 0, width: 0 });
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (pinned && card) {
      setSize({ height: card.offsetHeight, width: card.offsetWidth });
    }
  }, [pinned]);
  return { cardRef, size };
}

/** The card beside a pinned element: say what is wrong with it, copy it, or open its code. */
export function PickerNote({
  actions,
  labels,
  onUnpin,
  pinned,
  view,
}: {
  actions: NoteActions;
  labels: FeedbackWidgetLabels;
  onUnpin: () => void;
  pinned: AimedElement;
  view: VisibleViewport;
}) {
  const { copy, onPick } = actions;
  const [note, setNote] = useState("");
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const { cardRef, size } = useCardSize(pinned);
  const trimmedNote = note.trim();

  useEffect(() => {
    if (pinned) {
      noteRef.current?.focus({ preventScroll: true });
    }
  }, [pinned]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onPick(pinned.element, trimmedNote);
  };
  const submitWithEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isSubmitEnter(event.nativeEvent)) {
      return;
    }
    event.preventDefault();
    if (copy && !trimmedNote) {
      copy.onCopy(pinned.element, "");
    } else {
      onPick(pinned.element, trimmedNote);
    }
  };

  return (
    <form
      className="picker-note raised"
      onSubmit={submit}
      ref={cardRef}
      style={noteCardPosition(pinned.rect, view, size)}
    >
      <p className="picker-note-target">
        <AimedElementName aimed={pinned} />
      </p>
      <textarea
        aria-label={labels.elementNote}
        className="field"
        maxLength={MAX_SELECTION_COMMENT_LENGTH}
        onChange={(event) => setNote(event.target.value)}
        onKeyDown={submitWithEnter}
        placeholder={labels.elementNotePlaceholder}
        ref={noteRef}
        rows={2}
        value={note}
      />
      <NoteButtons
        actions={actions}
        element={pinned.element}
        labels={labels}
        note={trimmedNote}
        onUnpin={onUnpin}
      />
    </form>
  );
}

function NoteButtons({
  actions: { copy, inspect },
  element,
  labels,
  note,
  onUnpin,
}: {
  actions: NoteActions;
  element: Element;
  labels: FeedbackWidgetLabels;
  note: string;
  onUnpin: () => void;
}) {
  return (
    <div className="picker-note-actions">
      <button
        aria-label={labels.pickAnother}
        className="icon-btn"
        onClick={onUnpin}
        title={labels.pickAnother}
        type="button"
      >
        <TargetIcon />
      </button>
      {copy && (
        <button
          aria-label={copy.label}
          className="icon-btn"
          onClick={() => copy.onCopy(element, note)}
          title={copy.label}
          type="button"
        >
          <CopyIcon />
        </button>
      )}
      {inspect && (
        <button
          className="button quiet"
          onClick={() => inspect.onInspect(element)}
          type="button"
        >
          <CodeIcon />
          {inspect.label}
        </button>
      )}
      <button className="button pick-action" type="submit">
        {labels.attachElement}
      </button>
    </div>
  );
}
