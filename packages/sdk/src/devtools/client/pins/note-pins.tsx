import type { RefObject } from "react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { SelectionOutline } from "../../../feedback/ui/selection-outline";
import {
  listenOnPageAndWidget,
  listenToKeydown,
} from "../../../feedback/ui/widget-events";
import type { CodeTarget } from "../code/use-code-lookup";
import { NoteCard } from "../notes/note-card";
import type { NotesSnapshot } from "../notes/store/note-store";
import type { PinAnchor } from "./use-pin-anchors";
import { usePinAnchors } from "./use-pin-anchors";

const PIN_SIZE = 24;
const EDGE_GAP = 12;
const POPOVER_GAP = 8;
const POPOVER_WIDTH = 320;

function pinPosition(anchor: PinAnchor) {
  return {
    left: Math.min(
      Math.max(anchor.x - PIN_SIZE / 2, EDGE_GAP),
      window.innerWidth - PIN_SIZE - EDGE_GAP
    ),
    top: Math.min(
      Math.max(anchor.y - PIN_SIZE, EDGE_GAP),
      window.innerHeight - PIN_SIZE - EDGE_GAP
    ),
  };
}

/** Beside the pin, on its right when the popover fits there. */
function popoverLeft(pinLeft: number): number {
  const fitsRight =
    pinLeft + PIN_SIZE + POPOVER_GAP + POPOVER_WIDTH + EDGE_GAP <
    window.innerWidth;
  return fitsRight
    ? pinLeft + PIN_SIZE + POPOVER_GAP
    : Math.max(EDGE_GAP, pinLeft - POPOVER_GAP - POPOVER_WIDTH);
}

/** Closes the note on Escape or a press outside it. Its own pin is left out: pressing that toggles the note. */
function usePopoverDismissal({
  noteId,
  onClose,
  popoverRef,
}: {
  noteId: string;
  onClose: () => void;
  popoverRef: RefObject<HTMLDialogElement | null>;
}) {
  useEffect(() => {
    const closeOnOutsidePress = (event: Event) => {
      const path = event.composedPath();
      const isInside = path.some(
        (node) =>
          node === popoverRef.current ||
          (node instanceof HTMLElement && node.dataset.pin === noteId)
      );
      if (!isInside) {
        onClose();
      }
    };
    const stopOutsidePress = listenOnPageAndWidget(popoverRef.current, {
      capture: true,
      listener: closeOnOutsidePress,
      type: "pointerdown",
    });
    const stopKeys = listenToKeydown(popoverRef.current, (event) => {
      if (event.key === "Escape" && !event.isComposing) {
        onClose();
      }
    });
    return () => {
      stopOutsidePress();
      stopKeys();
    };
  }, [noteId, onClose, popoverRef]);
}

function NotePopover({
  anchor,
  notes,
  onClose,
  onOpenCode,
}: {
  anchor: PinAnchor;
  notes: NotesSnapshot;
  onClose: () => void;
  onOpenCode?: (target: CodeTarget) => void;
}) {
  const popoverRef = useRef<HTMLDialogElement>(null);
  const [top, setTop] = useState<number | null>(null);
  const pin = pinPosition(anchor);

  useLayoutEffect(() => {
    const height = popoverRef.current?.offsetHeight ?? 0;
    setTop(
      Math.max(
        EDGE_GAP,
        Math.min(pin.top, window.innerHeight - height - EDGE_GAP)
      )
    );
  }, [pin.top]);

  usePopoverDismissal({ noteId: anchor.note.id, onClose, popoverRef });

  return (
    <dialog
      aria-label={`Note ${anchor.number}`}
      className="dt-popover raised"
      open
      ref={popoverRef}
      style={{
        left: popoverLeft(pin.left),
        top: top ?? pin.top,
        visibility: top === null ? "hidden" : "visible",
      }}
    >
      <NoteCard
        isLocating={notes.activity[anchor.note.id] === "locating"}
        note={anchor.note}
        onOpenCode={
          onOpenCode &&
          ((target) => {
            onClose();
            onOpenCode(target);
          })
        }
        pinNumber={anchor.number}
      />
    </dialog>
  );
}

/** Figma-style: one numbered bubble per note on this page, its note one click away. */
export function NotePins({
  isVisible,
  notes,
  onOpenCode,
}: {
  isVisible: boolean;
  notes: NotesSnapshot;
  onOpenCode?: (target: CodeTarget) => void;
}) {
  const anchors = usePinAnchors(notes.notes, isVisible);
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const closePopover = useCallback(() => setOpenNoteId(null), []);
  const openAnchor = anchors.find((anchor) => anchor.note.id === openNoteId);

  return (
    <>
      {anchors.map((anchor) => (
        <button
          aria-expanded={anchor.note.id === openNoteId}
          aria-label={`Note ${anchor.number}: ${anchor.note.note || anchor.note.selection.label}`}
          className="dt-pin"
          data-locating={notes.activity[anchor.note.id] === "locating"}
          data-pin={anchor.note.id}
          data-sent={Boolean(anchor.note.sent)}
          key={anchor.note.id}
          onClick={() =>
            setOpenNoteId((current) =>
              current === anchor.note.id ? null : anchor.note.id
            )
          }
          style={pinPosition(anchor)}
          type="button"
        >
          {anchor.number}
        </button>
      ))}
      {openAnchor && (
        <>
          <SelectionOutline node={openAnchor.element} />
          <NotePopover
            anchor={openAnchor}
            notes={notes}
            onClose={closePopover}
            onOpenCode={onOpenCode}
          />
        </>
      )}
    </>
  );
}
