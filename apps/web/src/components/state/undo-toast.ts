import { toast } from "@ctrl-ui/react/ui/toast";

/** Long enough to read the line, notice the slip and reach the button. */
const UNDO_TIMEOUT_MS = 8000;

interface UndoToastOptions {
  /** What just happened, e.g. "Moved to Planned". */
  message: string;
  /** Puts it back. May be async and may fail. */
  onUndo: () => Promise<unknown> | unknown;
}

function showUndoError(onUndo: UndoToastOptions["onUndo"]) {
  toast.error("Couldn’t undo that. Nothing else has changed.", {
    actionProps: {
      children: "Try again",
      onClick: () => runUndo(onUndo),
    },
  });
}

async function runUndo(onUndo: UndoToastOptions["onUndo"]): Promise<void> {
  try {
    await onUndo();
  } catch {
    showUndoError(onUndo);
  }
}

/**
 * Reversible actions run at once and offer a way back, instead of asking first.
 * Returns the toast id for `toast.dismiss`.
 */
export function showUndoToast({ message, onUndo }: UndoToastOptions): string {
  return toast(message, {
    actionProps: { children: "Undo", onClick: () => runUndo(onUndo) },
    timeout: UNDO_TIMEOUT_MS,
    type: "success",
  });
}
