"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Doc, Id } from "@reflet/backend/convex/_generated/dataModel";
import type { Announcement } from "@reflet/backend/convex/changelog/tableFields";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useReleaseWriter } from "@/features/changelog/hooks/editor/use-release-writer";
import type {
  FieldEdits,
  ReleaseText,
} from "@/features/changelog/lib/editor/release-text";
import {
  hasEdits,
  isBlank,
  markSaved,
  shownText,
  storedText,
  unsavedEdits,
} from "@/features/changelog/lib/editor/release-text";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

const AUTO_SAVE_DELAY_MS = 500;

export type SaveState =
  | { status: "blank" }
  | { status: "saving" }
  | { message: string; status: "failed" }
  | { at: number; status: "saved" };

interface UseReleaseTextOptions {
  /** Who hears about it, when somebody chose before the first save. */
  announcement?: Announcement;
  initialRelease: Doc<"releases"> | undefined;
  /** The first save gave the page its address. */
  onCreated?: (id: Id<"releases">) => void;
  organizationId: Id<"organizations">;
  suggestedVersion: string;
}

/** The release as the server has it, from the moment there is one. */
function useLiveRelease(
  initialRelease: Doc<"releases"> | undefined,
  onCreated: UseReleaseTextOptions["onCreated"]
) {
  const [createdId, setCreatedId] = useState<Id<"releases"> | null>(null);
  const releaseId = initialRelease?._id ?? createdId;
  const live = useQuery(
    api.changelog.queries.get,
    releaseId ? { id: releaseId } : "skip"
  );
  const handleCreated = (id: Id<"releases">) => {
    setCreatedId(id);
    onCreated?.(id);
  };
  return { handleCreated, release: live ?? initialRelease, releaseId };
}

/** Saves half a second after the last key, and what is left when the page goes. */
function useAutoSave(edits: FieldEdits, save: () => void) {
  const saveNow = useEffectEvent(save);
  useEffect(() => {
    if (!hasEdits(unsavedEdits(edits))) {
      return;
    }
    const timer = setTimeout(saveNow, AUTO_SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [edits]);

  useEffect(() => () => saveNow(), []);
}

function useLeaveGuard(isUnsaved: boolean) {
  useEffect(() => {
    if (!isUnsaved) {
      return;
    }
    const handleLeave = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", handleLeave);
    return () => window.removeEventListener("beforeunload", handleLeave);
  }, [isUnsaved]);
}

/** The version is picked in one go, so its answer comes back at once. */
function useReleaseVersion({
  release,
  suggestedVersion,
  whenCreated,
}: {
  release: Doc<"releases"> | undefined;
  suggestedVersion: string;
  whenCreated: () => Promise<Id<"releases"> | null>;
}) {
  const updateRelease = useMutation(api.changelog.mutations.update);
  const [chosen, setChosen] = useState<string | null>(null);
  // A suggestion only seeds a release that does not exist yet: an existing one
  // shows the version it will actually publish with.
  const version = release
    ? (release.version ?? "")
    : (chosen ?? suggestedVersion);

  /** Resolves to what is wrong with it, or to null. */
  const setVersion = async (next: string): Promise<string | null> => {
    setChosen(next.trim());
    const id = release?._id ?? (await whenCreated());
    if (!id) {
      return null;
    }
    try {
      await updateRelease({ id, version: next.trim() });
      return null;
    } catch (error) {
      return convexErrorMessage(error, "Couldn’t save the version. Try again.");
    }
  };

  return { setVersion, version };
}

/**
 * Runs the saves and keeps why the last one failed. Saves overlap while
 * somebody types: one that worked says nothing about those sent after it.
 */
function useSaves() {
  const [isSaving, setIsSaving] = useState(false);
  const [failure, setFailure] = useState<{
    message: string;
    save: number;
  } | null>(null);
  const lastSave = useRef(0);

  const run = async <Result>(save: () => Promise<Result>): Promise<Result> => {
    lastSave.current += 1;
    const thisSave = lastSave.current;
    try {
      const result = await withPending(setIsSaving, save);
      setFailure((current) =>
        current && current.save > thisSave ? current : null
      );
      return result;
    } catch (error) {
      setFailure({
        message: convexErrorMessage(
          error,
          "Check your connection and try again."
        ),
        save: thisSave,
      });
      throw error;
    }
  };

  return { isSaving, problem: failure?.message ?? null, run };
}

function saveStateOf({
  isUnsaved,
  problem,
  release,
}: {
  isUnsaved: boolean;
  problem: string | null;
  release: Doc<"releases"> | undefined;
}): SaveState {
  if (problem !== null) {
    return { message: problem, status: "failed" };
  }
  if (isUnsaved) {
    return { status: "saving" };
  }
  return release
    ? { at: release.updatedAt, status: "saved" }
    : { status: "blank" };
}

export function useReleaseText({
  announcement,
  initialRelease,
  onCreated,
  organizationId,
  suggestedVersion,
}: UseReleaseTextOptions) {
  const { handleCreated, release, releaseId } = useLiveRelease(
    initialRelease,
    onCreated
  );
  const { whenCreated, write } = useReleaseWriter(
    organizationId,
    handleCreated
  );
  const { setVersion, version } = useReleaseVersion({
    release,
    suggestedVersion,
    whenCreated,
  });
  const [edits, setEdits] = useState<FieldEdits>({});
  const { isSaving, problem, run } = useSaves();
  const text = shownText(edits, storedText(release), release !== undefined);
  const unsaved = unsavedEdits(edits);
  const hasSomething = releaseId !== null || !isBlank(text);

  const saveRelease = async (): Promise<Id<"releases">> => {
    if (releaseId && !hasEdits(unsaved)) {
      return releaseId;
    }
    return await run(async () => {
      const id = await write({
        announcement,
        edits: unsaved,
        releaseId,
        text,
        version,
      });
      setEdits((current) => markSaved(current, unsaved));
      return id;
    });
  };

  /** For saves nobody waits for: the state in the top bar tells the outcome. */
  const saveQuietly = () => {
    if (hasSomething && hasEdits(unsaved)) {
      saveRelease().catch(() => undefined);
    }
  };

  const isUnsaved = isSaving || (hasSomething && hasEdits(unsaved));
  useAutoSave(edits, saveQuietly);
  useLeaveGuard(isUnsaved);

  const editField = (field: keyof ReleaseText) => (value: string) =>
    setEdits((current) => ({ ...current, [field]: { isSaved: false, value } }));

  return {
    /** Lets a text that replaces everything on the server through. */
    discardEdits: () => setEdits({}),
    release,
    releaseId,
    retrySave: saveQuietly,
    saveRelease,
    saveState: saveStateOf({ isUnsaved, problem, release }),
    setDescription: editField("description"),
    setTitle: editField("title"),
    setVersion,
    text,
    version,
    whenCreated,
  };
}

export type ReleaseTextState = ReturnType<typeof useReleaseText>;
