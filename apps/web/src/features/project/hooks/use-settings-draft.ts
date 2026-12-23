"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import type { PrimitiveAtom } from "jotai";
import { useStore } from "jotai";
import { useState } from "react";
import { useWayBack } from "@/features/project/hooks/use-leave-guard";
import type { KeptEdits } from "@/hooks/use-kept-edits";
import { hasKeptEdits, useKeptEdits } from "@/hooks/use-kept-edits";
import { useLeaveSignal } from "@/hooks/use-leave-signal";
import { convexErrorMessage } from "@/lib/convex-error-message";
import type { Fields } from "@/lib/draft-changes";
import { changesFrom, hasChanges } from "@/lib/draft-changes";
import { withPending } from "@/lib/with-pending";

type SaveStatus = "failed" | "idle" | "saved" | "saving";

const SAVE_FAILED = "Couldn’t save. Your changes are still here. Try again.";
const NOT_ALL_SAVED =
  "The first ones are saved. What you changed after that waits there.";

interface SettingsDraftOptions<Values extends object> {
  drafts: PrimitiveAtom<KeptEdits<Values>>;
  /** What is edited here, for somebody on another page, e.g. "Portal changes". */
  name: string;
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
  /** A save is on its way, also when somebody already edits on. */
  isSending: boolean;
  name: string;
  save: () => Promise<void>;
  set: (edits: Partial<Values>) => void;
  status: SaveStatus;
  /** What is saved, with the edits on top. */
  values: Values;
}

/** One page, one save: edits pile up until "Save changes" sends them together. */
export function useSettingsDraft<Values extends Fields<Values>>({
  drafts,
  name,
  onSave,
  organizationId,
  saved,
}: SettingsDraftOptions<Values>): SettingsDraft<Values> {
  const store = useStore();
  const leaveSignal = useLeaveSignal();
  const offerWayBack = useWayBack(name);
  const edits = useKeptEdits(drafts, { id: organizationId, live: saved });
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const changes = changesFrom(saved, edits.values);
  const isDirty = hasChanges(changes);

  const startOver = () => {
    setStatus("idle");
    setError(null);
  };

  const set = (change: Partial<Values>) => {
    edits.change(change);
    startOver();
  };

  const discard = () => {
    edits.discard();
    startOver();
  };

  const reportSaved = () => {
    if (hasKeptEdits(store.get(drafts), organizationId)) {
      offerWayBack(NOT_ALL_SAVED);
      return;
    }
    toast.success(`${name} are live`);
  };

  const save = async () => {
    if (!isDirty || status === "saving") {
      return;
    }
    const signal = leaveSignal();
    setStatus("saving");
    setError(null);
    try {
      await withPending(setIsSending, () => onSave(changes));
      edits.settle(changes);
      setStatus((current) => (current === "saving" ? "saved" : current));
      if (signal.aborted) {
        reportSaved();
      }
    } catch (saveError) {
      const reason = convexErrorMessage(saveError, SAVE_FAILED);
      setError(reason);
      setStatus("failed");
      if (signal.aborted) {
        offerWayBack(reason);
      }
    }
  };

  return {
    discard,
    error,
    isDirty,
    isSending,
    name,
    save,
    set,
    status,
    values: edits.values,
  };
}
