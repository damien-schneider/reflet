"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import type { ReleaseRow } from "@/features/changelog/lib/releases/release-copy";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { countOf } from "@/lib/count-words";
import { withPending } from "@/lib/with-pending";

/** Backfilled drafts come by the dozen, so they are published by the dozen. */
export function useDraftSelection(drafts: readonly ReleaseRow[]) {
  const publishDrafts = useMutation(
    api.changelog.retroactive.publishRetroactiveDrafts
  );
  const discardDrafts = useMutation(
    api.changelog.retroactive.discardRetroactiveDrafts
  );
  const [picked, setPicked] = useState<ReadonlySet<Id<"releases">> | null>(
    null
  );
  const [isBusy, setIsBusy] = useState(false);
  const selectable = drafts.filter(({ origin }) => origin === "import");
  const releaseIds = selectable
    .map(({ id }) => id)
    .filter((id) => picked?.has(id));

  const run = (action: () => Promise<unknown>, done: string) =>
    withPending(setIsBusy, async () => {
      try {
        await action();
        setPicked(null);
        toast.success(done);
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t change these drafts. Try again.")
        );
      }
    });

  const countText = countOf(releaseIds.length, "release");

  return {
    discard: () =>
      run(() => discardDrafts({ releaseIds }), `${countText} discarded.`),
    isBusy,
    isSelecting: picked !== null && selectable.length > 0,
    publish: () =>
      run(
        () => publishDrafts({ releaseIds, useHistoricalDates: true }),
        `${countText} online, with the original dates.`
      ),
    selectableIds: new Set(selectable.map(({ id }) => id)),
    selectAll: () => setPicked(new Set(selectable.map(({ id }) => id))),
    selectedIds: new Set(releaseIds),
    stop: () => setPicked(null),
    toggle: (id: Id<"releases">) => {
      const next = new Set(picked);
      if (!next.delete(id)) {
        next.add(id);
      }
      setPicked(next);
    },
  };
}

export type DraftSelection = ReturnType<typeof useDraftSelection>;
