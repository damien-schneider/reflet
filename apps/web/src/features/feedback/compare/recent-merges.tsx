"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { useId, useState } from "react";
import { GroupHead } from "@/components/list/group-head";
import { RelativeAge } from "@/components/list/relative-age";
import { requestHref } from "@/features/feedback/workspace/request-links";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

type Merge = FunctionReturnType<
  typeof api.duplicates.merge.getMergeHistory
>[number];

const FIRST_MERGES = 5;

function UndoMerge({ merge }: { merge: Merge }) {
  const undoMerge = useMutation(api.duplicates.merge.undoMerge);
  const [isUndoing, setIsUndoing] = useState(false);
  if (merge.undoneAt) {
    return (
      <Text as="span" size="label" tone="muted">
        Undone
      </Text>
    );
  }
  if (!merge.canUndo) {
    return null;
  }
  const undo = async () => {
    try {
      await withPending(setIsUndoing, () => undoMerge({ mergeId: merge._id }));
      toast.success(`“${merge.sourceTitle}” is its own request again`);
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t undo the merge. Try again.")
      );
    }
  };
  return (
    <Button
      aria-label={`Undo merging ${merge.sourceTitle}`}
      disabled={isUndoing}
      focusableWhenDisabled
      onClick={undo}
      size="xs"
      variant="surface"
    >
      Undo
    </Button>
  );
}

function MergeRow({ merge, slug }: { merge: Merge; slug: string }) {
  return (
    <li className="flex min-h-10 items-center gap-4 py-1.5">
      <Text className="min-w-0 flex-1 text-pretty break-words" tone="muted">
        {merge.sourceTitle} went into{" "}
        <Link
          className="text-foreground rounded-sm underline-offset-3 hover:underline"
          href={requestHref(slug, merge.targetFeedbackId)}
        >
          {merge.targetTitle}
        </Link>
      </Text>
      <UndoMerge merge={merge} />
      <RelativeAge at={merge.mergedAt} className="w-8 shrink-0 text-end" />
    </li>
  );
}

/** The last fifty merges. Each can be taken back for a day. */
export function RecentMerges({ workspace }: { workspace: RequestWorkspace }) {
  const headId = useId();
  const [showsAll, setShowsAll] = useState(false);
  const merges = useQuery(api.duplicates.merge.getMergeHistory, {
    organizationId: workspace.id,
  });
  if (!merges || merges.length === 0) {
    return null;
  }
  const shown = showsAll ? merges : merges.slice(0, FIRST_MERGES);
  return (
    <section
      aria-labelledby={headId}
      className="mt-20 flex flex-col gap-2 pb-10"
    >
      <GroupHead id={headId} label="Merged lately" />
      <ul className="flex flex-col">
        {shown.map((merge) => (
          <MergeRow key={merge._id} merge={merge} slug={workspace.slug} />
        ))}
      </ul>
      {shown.length < merges.length ? (
        <Button
          className="self-start"
          onClick={() => setShowsAll(true)}
          variant="quiet"
        >
          Show all {merges.length}
        </Button>
      ) : null}
    </section>
  );
}
