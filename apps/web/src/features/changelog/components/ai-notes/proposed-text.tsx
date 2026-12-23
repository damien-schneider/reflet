"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { SectionHead } from "@/components/page/section/section-head";
import { TextDiff } from "@/features/changelog/components/ai-notes/text-diff";
import type { ReleaseText } from "@/features/changelog/lib/editor/release-text";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

const HEADING_ID = "proposed-text-heading";

interface ProposedTextProps {
  current: ReleaseText;
  /** Before the text is replaced: unsaved words must not win over it. */
  onApply: () => void;
  releaseId: Id<"releases">;
}

/** One answer at a time: the text is replaced or it stays. */
function useAnswer() {
  const [isBusy, setIsBusy] = useState(false);
  const answer = (action: () => Promise<unknown>) =>
    withPending(setIsBusy, async () => {
      try {
        await action();
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t write the text. Try again.")
        );
      }
    });
  return { answer, isBusy };
}

/** A text by AI or from GitHub, next to words of your own. You choose. */
export function ProposedText({
  current,
  onApply,
  releaseId,
}: ProposedTextProps) {
  const draft = useQuery(api.changelog.release_drafts.getPendingDraft, {
    releaseId,
  });
  const applyDraft = useMutation(api.changelog.release_drafts.applyDraft);
  const dismissDraft = useMutation(api.changelog.release_drafts.dismissDraft);
  const { answer, isBusy } = useAnswer();

  if (!draft) {
    return null;
  }

  const handleApply = () => {
    onApply();
    return answer(() => applyDraft({ draftId: draft._id }));
  };

  return (
    <section
      aria-labelledby={HEADING_ID}
      className="bg-well mb-6 flex flex-col gap-4 rounded-lg p-4 sm:p-5"
    >
      <SectionHead
        as="h2"
        hint="Your own text is untouched until you choose."
        id={HEADING_ID}
        title={
          draft.origin === "github"
            ? "The release notes on GitHub changed"
            : "A new version from your commits"
        }
      />
      {draft.title !== undefined && draft.title !== current.title ? (
        <TextDiff
          current={current.title}
          label="Title"
          proposed={draft.title}
        />
      ) : null}
      <TextDiff
        current={current.description}
        label="Text"
        proposed={draft.description}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={isBusy}
          focusableWhenDisabled
          onClick={handleApply}
          variant="surface"
        >
          Use this version
        </Button>
        <Button
          disabled={isBusy}
          focusableWhenDisabled
          onClick={() => answer(() => dismissDraft({ draftId: draft._id }))}
          variant="ghost"
        >
          Keep mine
        </Button>
      </div>
    </section>
  );
}
