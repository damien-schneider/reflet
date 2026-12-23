import { deriveTitle, uploadBlob } from "../../../feedback/core/submit";
import type {
  CreateFeedbackResponse,
  FeedbackContext,
  SaveScreenshotParams,
} from "../../../types";
import { reportFailure } from "../notices";
import type { BoardCall } from "../route/dev-route";
import type { DevNote } from "./store/dev-note";
import type { StoredImage } from "./store/note-database";
import { noteStore } from "./store/note-store";

const DEVTOOLS_SOURCE = "reflet-devtools";

function reportContext(note: DevNote): FeedbackContext {
  return {
    ...note.capturedContext,
    metadata: { ...note.capturedContext.metadata, source: DEVTOOLS_SOURCE },
    selections: [{ ...note.selection, comment: note.note || undefined }],
  };
}

/** A note the board already has. */
interface FiledNote {
  boardCall: BoardCall;
  feedbackId: string;
  note: DevNote;
  title: string;
}

async function attachCloseUp(
  { boardCall, feedbackId, note }: FiledNote,
  closeUp: StoredImage
) {
  const { uploadUrl } = await boardCall<{ uploadUrl: string }>(
    "/api/v1/feedback/screenshot/upload-url",
    { body: {} }
  );
  const storageId = await uploadBlob(uploadUrl, closeUp);
  await boardCall("/api/v1/feedback/screenshot/save", {
    body: {
      captureSource: "element",
      feedbackId,
      filename: "element.png",
      height: closeUp.height,
      mimeType: closeUp.mimeType,
      pageUrl: note.capturedContext.url,
      size: closeUp.blob.size,
      storageId,
      width: closeUp.width,
    } satisfies SaveScreenshotParams,
  });
}

function uploadCloseUp(filed: FiledNote) {
  noteStore
    .readCloseUp(filed.note.id)
    .then((closeUp) => closeUp && attachCloseUp(filed, closeUp))
    .catch((error: unknown) =>
      reportFailure(
        `"${filed.title}" is on the board, but its close-up did not upload`,
        error,
        () => uploadCloseUp(filed)
      )
    );
}

function markSent(noteId: string, feedbackId: string, title: string) {
  noteStore
    .patch(noteId, (note) => ({
      ...note,
      sent: { at: Date.now(), feedbackId },
    }))
    .catch((error: unknown) =>
      reportFailure(
        `"${title}" is on the board, but not marked sent here`,
        error,
        () => markSent(noteId, feedbackId, title)
      )
    );
}

/**
 * Files the latest version of the note exactly once: a failure after the
 * board has it only ever retries the local step, never the filing.
 */
async function fileNote(boardCall: BoardCall, noteId: string): Promise<void> {
  const note = noteStore
    .getSnapshot()
    .notes.find((stored) => stored.id === noteId);
  if (!note || note.sent) {
    noteStore.setActivity(noteId, null);
    return;
  }
  const title = deriveTitle(note.note) || `Note on ${note.selection.label}`;
  let feedbackId: string;
  try {
    const created = await boardCall<Partial<CreateFeedbackResponse>>(
      "/api/v1/feedback/create",
      {
        body: {
          context: reportContext(note),
          description: note.note || title,
          title,
        },
      }
    );
    if (typeof created.feedbackId !== "string") {
      throw new Error("The board answered without a feedback id.");
    }
    feedbackId = created.feedbackId;
  } catch (error) {
    noteStore.setActivity(noteId, null);
    reportFailure(`"${title}" was not sent`, error, () => {
      sendNote(boardCall, noteId);
    });
    return;
  }
  markSent(noteId, feedbackId, title);
  noteStore.setActivity(noteId, null);
  uploadCloseUp({ boardCall, feedbackId, note, title });
}

let line = Promise.resolve();

/**
 * Notes wait in one line, so the board keeps their order. A note that is asked
 * for again while it waits is on the board by its next turn, and stays there once.
 */
function sendNote(boardCall: BoardCall, noteId: string): Promise<void> {
  noteStore.setActivity(noteId, "sending");
  const turn = () => fileNote(boardCall, noteId);
  line = line.then(turn, turn);
  return line;
}

/** Oldest first: the order the notes were taken in. */
export async function sendNotesToBoard(
  notes: DevNote[],
  boardCall: BoardCall
): Promise<void> {
  const oldestFirst = [...notes].sort((a, b) => a.createdAt - b.createdAt);
  await Promise.all(oldestFirst.map((note) => sendNote(boardCall, note.id)));
}
