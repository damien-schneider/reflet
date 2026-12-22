import { useEffect } from "react";
import { findOnPage } from "./find-on-page";
import { enrichNote, hasTriedToLocate } from "./notes/capture-note";
import { isActiveNote, isNoteOnPage } from "./notes/store/dev-note";
import type { NotesSnapshot } from "./notes/store/note-store";
import { useNotes } from "./notes/store/note-store";
import type { DevRouteState } from "./route/use-dev-route";
import { useDevRoute } from "./route/use-dev-route";
import { useDevtoolsSessions } from "./sessions/devtools-sessions";

function canConnectBoard(route: DevRouteState, publicKey: string | null) {
  return (
    route.kind === "ready" &&
    route.status.board.kind === "disconnected" &&
    route.status.board.canConnect &&
    publicKey !== null
  );
}

/** A reload in the middle of locating left these without a source; finish the job once. */
function useResumeLocating(notes: NotesSnapshot, route: DevRouteState) {
  useEffect(() => {
    if (route.kind === "checking") {
      return;
    }
    for (const note of notes.notes) {
      const isUnlocated =
        note.source === null &&
        isActiveNote(note) &&
        notes.activity[note.id] === undefined &&
        !hasTriedToLocate(note.id) &&
        isNoteOnPage(note, window.location.pathname);
      const element = isUnlocated ? findOnPage(note.selection.selector) : null;
      if (element) {
        enrichNote(note.id, element, route.kind === "ready").catch(() => null);
      }
    }
  }, [notes, route.kind]);
}

/** What every part of the devtools reads: the dev route, the notes, the sessions and the board connection. */
export function useDevtoolsData(publicKey: string | null) {
  const { refresh, route } = useDevRoute();
  const notes = useNotes();
  useResumeLocating(notes, route);
  const canConnect = canConnectBoard(route, publicKey);
  const sessions = useDevtoolsSessions({
    canConnect,
    onUnauthorized: refresh,
    route,
  });
  return { canConnect, notes, publicKey, refresh, route, sessions };
}

export type DevtoolsData = ReturnType<typeof useDevtoolsData>;
