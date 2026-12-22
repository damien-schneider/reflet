"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { InlineFeedbackTag } from "./inline-feedback-form";
import { ComposerIcon, InlineFeedbackForm } from "./inline-feedback-form";
import {
  useComposerExpansion,
  useInlineFeedbackForm,
} from "./use-inline-feedback-composer";

export interface InlineSubmitData {
  attachments: string[];
  description: string;
  email: string;
  tagId?: Id<"tags">;
  title: string;
}

interface InlineFeedbackInputProps {
  isAdmin?: boolean;
  isMember: boolean;
  onSubmit: (data: InlineSubmitData) => Promise<void>;
  ref?: React.Ref<InlineFeedbackInputHandle>;
  tags?: InlineFeedbackTag[];
}

export interface InlineFeedbackInputHandle {
  focus: () => void;
  scrollIntoView: () => void;
}

function CollapsedComposerButton({
  buttonRef,
  onOpen,
}: {
  buttonRef: React.Ref<HTMLButtonElement>;
  onOpen: () => void;
}) {
  return (
    <Button
      className="w-full justify-start [--cui-button-gap:calc(var(--spacing)*3)] [--cui-button-height:calc(var(--spacing)*16)] [--cui-button-padding-inline:calc(var(--spacing)*4)] [--cui-button-radius:var(--radius-xl)]"
      onClick={onOpen}
      ref={buttonRef}
      size="md"
      variant="ghost"
    >
      <ComposerIcon />
      <span className="text-muted-foreground font-normal">
        Share an idea or suggestion…
      </span>
    </Button>
  );
}

export function InlineFeedbackInput({
  isMember,
  isAdmin,
  onSubmit,
  tags,
  ref,
}: InlineFeedbackInputProps) {
  const {
    collapse,
    containerRef,
    expandAndFocus,
    inputRef,
    isExpanded,
    openButtonRef,
  } = useComposerExpansion(ref);
  const composer = useInlineFeedbackForm({ collapse, isMember, onSubmit });

  return (
    <div ref={containerRef}>
      <div
        className={cn(
          "bg-card rounded-xl border transition-[border-color,box-shadow] duration-(--duration-fast)",
          isExpanded
            ? "border-border focus-within:border-ring shadow-sm"
            : "border-border/50 hover:border-border border-dashed"
        )}
      >
        {isExpanded ? (
          <InlineFeedbackForm
            composer={composer}
            inputRef={inputRef}
            isMember={isMember}
            onCollapse={collapse}
            tagOptions={isAdmin ? tags : undefined}
          />
        ) : (
          <CollapsedComposerButton
            buttonRef={openButtonRef}
            onOpen={expandAndFocus}
          />
        )}
      </div>

      <p
        className="text-muted-foreground mt-2 text-center text-xs empty:hidden"
        role="status"
      >
        {composer.confirmation}
      </p>
    </div>
  );
}
