import { useSyncExternalStore } from "react";
import { describeStorageFailure } from "../../../../storage/indexed-db";
import type { DevNote, NotePatch } from "./dev-note";
import { isActiveNote, newestFirst } from "./dev-note";
import type { NoteDatabase } from "./note-database";
import { createNoteDatabase } from "./note-database";

/** In-memory only: a reload drops it, so nothing can stay stuck "sending". */
export type NoteActivity = "locating" | "sending";

export interface NotesSnapshot {
  activity: Readonly<Record<string, NoteActivity>>;
  error: string | null;
  notes: DevNote[];
  status: "failed" | "loading" | "ready";
}

type NotesChange = (notes: DevNote[]) => DevNote[];

interface PendingChange {
  change: NotesChange;
}

const CHANGE_CHANNEL = "reflet-devtools-notes";
const SERVER_SNAPSHOT: NotesSnapshot = {
  activity: {},
  error: null,
  notes: [],
  status: "loading",
};

export function unsentNoteCount(notes: NotesSnapshot): number {
  return notes.notes.filter((note) => isActiveNote(note) && !note.sent).length;
}

/**
 * The list is what IndexedDB holds with every in-flight change laid on top:
 * a change shows at once, a reload from another tab never drops it, and a
 * failed write simply leaves the overlay — the list never shows what did not
 * persist. Edits are field patches merged onto the stored note inside their
 * own transaction, so concurrent edits and lookups never overwrite each other
 * and never resurrect a deleted note.
 */
export class NoteStore {
  private readonly channel =
    typeof BroadcastChannel === "undefined"
      ? null
      : new BroadcastChannel(CHANGE_CHANNEL);
  private readonly database: NoteDatabase;
  private readonly listeners = new Set<() => void>();
  private pending: PendingChange[] = [];
  private snapshot = SERVER_SNAPSHOT;
  private stored: DevNote[] = [];

  constructor(database: NoteDatabase) {
    this.database = database;
    this.channel?.addEventListener("message", () => {
      this.reload();
    });
  }

  add = (note: DevNote): Promise<void> =>
    this.mutate(
      (notes) => [...notes.filter((other) => other.id !== note.id), note],
      () => this.database.add(note)
    );

  attachCloseUp: NoteDatabase["attachCloseUp"] = (noteId, closeUp) =>
    this.database.attachCloseUp(noteId, closeUp);

  getSnapshot = (): NotesSnapshot => this.snapshot;

  patch = (noteIds: string | string[], patch: NotePatch): Promise<void> => {
    const ids = typeof noteIds === "string" ? [noteIds] : noteIds;
    const patchedIds = new Set(ids);
    return this.mutate(
      (notes) =>
        notes.map((note) => (patchedIds.has(note.id) ? patch(note) : note)),
      () => this.database.patch(ids, patch)
    );
  };

  readCloseUp: NoteDatabase["readCloseUp"] = (noteId) =>
    this.database.readCloseUp(noteId);

  remove = (noteIds: string[]): Promise<void> => {
    const removedIds = new Set(noteIds);
    return this.mutate(
      (notes) => notes.filter((note) => !removedIds.has(note.id)),
      () => this.database.remove(noteIds)
    );
  };

  setActivity = (noteId: string, activity: NoteActivity | null): void => {
    const { [noteId]: _previous, ...others } = this.snapshot.activity;
    this.publish({
      activity: activity ? { ...others, [noteId]: activity } : others,
    });
  };

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    if (this.snapshot === SERVER_SNAPSHOT) {
      this.reload();
    }
    return () => this.listeners.delete(listener);
  };

  private async mutate(
    change: NotesChange,
    persist: () => Promise<void>
  ): Promise<void> {
    const entry: PendingChange = { change };
    this.pending = [...this.pending, entry];
    this.publish({});
    try {
      await persist();
      this.settleChange(entry, change(this.stored));
      this.channel?.postMessage("changed");
    } catch (error) {
      this.settleChange(entry, this.stored);
      throw new Error(describeStorageFailure(error));
    }
  }

  private publish(next: Partial<NotesSnapshot>): void {
    const notes = this.pending.reduce(
      (shown, { change }) => change(shown),
      this.stored
    );
    this.snapshot = { ...this.snapshot, ...next, notes: newestFirst(notes) };
    for (const listener of this.listeners) {
      listener();
    }
  }

  private async reload(): Promise<void> {
    try {
      this.stored = await this.database.load();
      this.publish({ error: null, status: "ready" });
    } catch (error) {
      this.stored = [];
      this.publish({ error: describeStorageFailure(error), status: "failed" });
    }
  }

  private settleChange(entry: PendingChange, stored: DevNote[]): void {
    this.stored = stored;
    this.pending = this.pending.filter((other) => other !== entry);
    this.publish({});
  }
}

export const noteStore = new NoteStore(createNoteDatabase());

export function useNotes(): NotesSnapshot {
  return useSyncExternalStore(
    noteStore.subscribe,
    noteStore.getSnapshot,
    () => SERVER_SNAPSHOT
  );
}
