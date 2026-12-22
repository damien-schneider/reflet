"use client";

import type { PrimitiveAtom } from "jotai";
import { useAtom } from "jotai";
import { useState } from "react";
import { changesFrom, hasChanges } from "@/features/project/lib/draft-changes";
import { convexErrorMessage } from "@/lib/convex-error-message";
import type { DraftsByWorkspace } from "@/store/settings-drafts";

type SaveStatus = "failed" | "idle" | "saved" | "saving";

const SAVE_FAILED = "Couldn’t save. Your changes are still here. Try again.";

interface SettingsDraftOptions<Values extends object> {
  drafts: PrimitiveAtom<DraftsByWorkspace<Values>>;
  /** Sends what changed. A rejection keeps the edits on the page. */
  onSave: (changes: Partial<Values>) => Promise<unknown>;
  organizationId: string;
  saved: Values;
}

export interface SettingsDraft<Values extends object> {
  discard: () => void;
  /** Why the last save failed, in a sentence a person can use. */
  error: string | null;
  isDirty: boolean;
  save: () => Promise<void>;
  set: (edits: Partial<Values>) => void;
  status: SaveStatus;
  /** What is saved, with the edits on top. */
  values: Values;
}

/** One page, one save: edits pile up until "Save changes" sends them together. */
export function useSettingsDraft<Values extends object>({
  drafts,
  onSave,
  organizationId,
  saved,
}: SettingsDraftOptions<Values>): SettingsDraft<Values> {
  const [allDrafts, setAllDrafts] = useAtom(drafts);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const changes = changesFrom(saved, allDrafts[organizationId] ?? {});
  const isDirty = hasChanges(changes);

  const set = (edits: Partial<Values>) => {
    setAllDrafts((all) => ({
      ...all,
      [organizationId]: { ...all[organizationId], ...edits },
    }));
    setStatus("idle");
    setError(null);
  };

  const discard = () => {
    setAllDrafts((all) => ({ ...all, [organizationId]: {} }));
    setStatus("idle");
    setError(null);
  };

  const save = async () => {
    if (!isDirty || status === "saving") {
      return;
    }
    setStatus("saving");
    setError(null);
    try {
      await onSave(changes);
      // What was typed while this was on its way is not saved yet: keep it.
      const sent = { ...saved, ...changes };
      setAllDrafts((all) => ({
        ...all,
        [organizationId]: changesFrom(sent, all[organizationId] ?? {}),
      }));
      setStatus((current) => (current === "saving" ? "saved" : current));
    } catch (saveError) {
      setError(convexErrorMessage(saveError, SAVE_FAILED));
      setStatus("failed");
    }
  };

  return {
    discard,
    error,
    isDirty,
    save,
    set,
    status,
    values: { ...saved, ...changes },
  };
}
