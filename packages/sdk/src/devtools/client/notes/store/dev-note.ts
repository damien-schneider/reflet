import type { ElementSelection, FeedbackContext } from "../../../../types";
import type { SourceRequest } from "../../route/dev-route";

export interface DevNote {
  /** Set by "Clear notes": hidden everywhere, restorable, deleted for good after a day. */
  archivedAt?: number;
  capturedContext: FeedbackContext;
  createdAt: number;
  id: string;
  note: string;
  selection: ElementSelection;
  sent?: { at: number; feedbackId: string };
  source: SourceRequest | null;
}

export type NotePatch = (note: DevNote) => DevNote;

export const ARCHIVE_TTL_MS = 24 * 60 * 60 * 1000;

export function newestFirst(notes: DevNote[]): DevNote[] {
  return [...notes].sort((a, b) => b.createdAt - a.createdAt);
}

export function isActiveNote(note: DevNote): boolean {
  return note.archivedAt === undefined;
}

export function isNoteOnPage(note: DevNote, pathname: string): boolean {
  const { url } = note.capturedContext;
  return url !== undefined && new URL(url).pathname === pathname;
}

/** Pin number of each note on this page, in the order they were written — pins and cards share it. */
export function pinNumbers(
  notes: DevNote[],
  pathname: string
): ReadonlyMap<string, number> {
  const onPage = notes
    .filter((note) => isActiveNote(note) && isNoteOnPage(note, pathname))
    .sort((a, b) => a.createdAt - b.createdAt);
  return new Map(onPage.map((note, index) => [note.id, index + 1]));
}
