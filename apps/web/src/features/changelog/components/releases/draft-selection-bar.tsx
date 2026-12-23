"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { X } from "@phosphor-icons/react";
import { useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import type { DraftSelection } from "@/features/changelog/hooks/releases/use-draft-selection";
import { countOf } from "@/lib/count-words";

/** Publishes or drops backfilled drafts together. Floats over the end of the list. */
export function DraftSelectionBar({
  selection,
}: {
  selection: DraftSelection;
}) {
  const [isDiscarding, setIsDiscarding] = useState(false);
  const { isBusy, isSelecting, selectedIds } = selection;
  if (!isSelecting) {
    return null;
  }
  const count = selectedIds.size;
  const drafts = countOf(count, "draft");

  return (
    <section
      aria-label="Selected drafts"
      className="bg-popover shadow-floating animate-in fade-in slide-in-from-bottom-2 sticky bottom-6 z-(--z-sticky) mx-auto mt-6 flex max-w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-xl py-1.5 ps-4 pe-1.5 duration-(--duration-base) motion-reduce:animate-none"
    >
      <Text aria-live="polite" as="p" size="label">
        {count === 0 ? "Pick the drafts to publish" : `${drafts} selected`}
        <Text as="span" className="max-sm:hidden" size="label" tone="muted">
          {" "}
          No emails are sent.
        </Text>
      </Text>
      <div className="flex items-center gap-1">
        <Button
          disabled={count === 0 || isBusy}
          focusableWhenDisabled
          onClick={selection.publish}
          variant="solid"
        >
          Publish with their original dates
        </Button>
        <Button
          disabled={count === 0 || isBusy}
          focusableWhenDisabled
          onClick={() => setIsDiscarding(true)}
          variant="ghost"
        >
          Discard
        </Button>
        <Button
          aria-label="Stop selecting"
          iconOnly
          onClick={selection.stop}
          variant="ghost"
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      <DestructiveConfirmDialog
        confirmLabel={`Discard ${drafts}`}
        description="You can bring them back from your git history at any time."
        onConfirm={selection.discard}
        onOpenChange={setIsDiscarding}
        open={isDiscarding}
        title={`Discard ${drafts}?`}
      />
    </section>
  );
}
