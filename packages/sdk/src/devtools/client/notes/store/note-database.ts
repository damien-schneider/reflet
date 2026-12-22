import type { CapturedImage } from "../../../../feedback/types";
import {
  committed,
  openDatabase,
  settle,
} from "../../../../storage/indexed-db";
import type { DevNote, NotePatch } from "./dev-note";
import { ARCHIVE_TTL_MS } from "./dev-note";

export type StoredImage = Omit<CapturedImage, "objectUrl">;

interface NotePayload {
  closeUp: StoredImage | null;
  noteId: string;
}

export interface NoteDatabase {
  add: (note: DevNote) => Promise<void>;
  /** Stored only while the note still exists: a late close-up must not outlive its note. */
  attachCloseUp: (noteId: string, closeUp: StoredImage) => Promise<void>;
  /** Loads the notes and drops archives past their day, in one readwrite pass. */
  load: () => Promise<DevNote[]>;
  /** Merged onto the stored note inside its own transaction: it never resurrects a deleted note. */
  patch: (noteIds: string[], patch: NotePatch) => Promise<void>;
  readCloseUp: (noteId: string) => Promise<StoredImage | null>;
  remove: (noteIds: string[]) => Promise<void>;
}

const DATABASE_NAME = "reflet-devtools";
const DATABASE_VERSION = 1;
const NOTES = "notes";
const PAYLOADS = "payloads";

function openNotesDatabase(): Promise<IDBDatabase> {
  return openDatabase({
    name: DATABASE_NAME,
    upgrade: (database) => {
      database.createObjectStore(NOTES, { keyPath: "id" });
      database.createObjectStore(PAYLOADS, { keyPath: "noteId" });
    },
    version: DATABASE_VERSION,
  });
}

function deleteNotes(transaction: IDBTransaction, noteIds: string[]): void {
  for (const noteId of noteIds) {
    transaction.objectStore(NOTES).delete(noteId);
    transaction.objectStore(PAYLOADS).delete(noteId);
  }
}

function patchNote(notes: IDBObjectStore, noteId: string, patch: NotePatch) {
  const request = notes.get(noteId);
  request.onsuccess = () => {
    const current: DevNote | undefined = request.result;
    if (current) {
      notes.put(patch(current));
    }
  };
}

async function loadNotes(transaction: IDBTransaction): Promise<DevNote[]> {
  const all: DevNote[] = await settle(transaction.objectStore(NOTES).getAll());
  const expiredBefore = Date.now() - ARCHIVE_TTL_MS;
  const isExpired = (note: DevNote) =>
    note.archivedAt !== undefined && note.archivedAt < expiredBefore;
  deleteNotes(
    transaction,
    all.filter(isExpired).map((note) => note.id)
  );
  await committed(transaction);
  return all.filter((note) => !isExpired(note));
}

export function createNoteDatabase(): NoteDatabase {
  let database: Promise<IDBDatabase> | null = null;
  const connect = () => {
    database ??= openNotesDatabase();
    return database;
  };
  const write = async (
    storeNames: string[],
    run: (transaction: IDBTransaction) => void
  ) => {
    const transaction = (await connect()).transaction(storeNames, "readwrite");
    run(transaction);
    await committed(transaction);
  };

  return {
    add: (note) =>
      write([NOTES, PAYLOADS], (transaction) => {
        transaction.objectStore(NOTES).put(note);
        transaction
          .objectStore(PAYLOADS)
          .put({ closeUp: null, noteId: note.id } satisfies NotePayload);
      }),
    attachCloseUp: (noteId, closeUp) =>
      write([NOTES, PAYLOADS], (transaction) => {
        const request = transaction.objectStore(NOTES).getKey(noteId);
        request.onsuccess = () => {
          if (request.result !== undefined) {
            transaction
              .objectStore(PAYLOADS)
              .put({ closeUp, noteId } satisfies NotePayload);
          }
        };
      }),
    load: async () =>
      loadNotes((await connect()).transaction([NOTES, PAYLOADS], "readwrite")),
    patch: (noteIds, patch) =>
      write([NOTES], (transaction) => {
        for (const noteId of noteIds) {
          patchNote(transaction.objectStore(NOTES), noteId, patch);
        }
      }),
    readCloseUp: async (noteId) => {
      const store = (await connect())
        .transaction(PAYLOADS, "readonly")
        .objectStore(PAYLOADS);
      const payload: NotePayload | undefined = await settle(store.get(noteId));
      return payload?.closeUp ?? null;
    },
    remove: (noteIds) =>
      write([NOTES, PAYLOADS], (transaction) =>
        deleteNotes(transaction, noteIds)
      ),
  };
}
