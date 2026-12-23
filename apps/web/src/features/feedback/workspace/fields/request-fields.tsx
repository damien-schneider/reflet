"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import dynamic from "next/dynamic";
import type { RefObject } from "react";
import { useId } from "react";
import { FormRefusal } from "@/components/ui/form/form-refusal";
import type { PostedBy } from "@/components/written/outside-media";
import { titleTooLong } from "@/features/feedback/workspace/fields/request-title";
import { takeFocus } from "@/lib/take-focus";

/** The editor is a third of the page. It comes when somebody starts to write. */
const DetailsEditor = dynamic(
  () =>
    import("@/components/ui/tiptap/markdown-editor").then(
      (module) => module.TiptapMarkdownEditor
    ),
  { loading: () => <div className="min-h-24" />, ssr: false }
);

export interface RequestText {
  description: string;
  title: string;
}

interface RequestFieldsProps extends RequestText, PostedBy {
  onChange: (change: Partial<RequestText>) => void;
  onSubmit: () => void;
  problem: string | null;
  /** In a dialog, which finds its first control by itself. */
  titleRef?: RefObject<HTMLTextAreaElement | null>;
}

/** One quiet surface for the title and the details, so writing comes first. */
export function RequestFields({
  by,
  description,
  onChange,
  onSubmit,
  problem: refusal,
  title,
  titleRef,
}: RequestFieldsProps) {
  const problemId = useId();
  const problem = refusal ?? titleTooLong(title);
  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn(
          "bg-well rounded-xl transition-shadow duration-(--duration-fast) ring-inset",
          problem
            ? "ring-destructive ring-1"
            : "ring-field-ring focus-within:ring-[1.5px]"
        )}
      >
        <div className="pt-2">
          <Textarea
            aria-describedby={problem ? problemId : undefined}
            aria-invalid={problem !== null}
            aria-label="What do people need?"
            className="block min-h-9 [--cui-field-background:transparent] [--cui-field-font-size:var(--text-heading-3)] [--cui-field-font-weight:600] [--cui-field-hover-background:transparent] [--cui-field-padding-inline:1.125rem] [--cui-field-shadow:0_0_transparent]"
            data-focus-ring="none"
            onChange={(event) => onChange({ title: event.target.value })}
            onKeyDown={(event) => {
              /** Enter also ends a Japanese or Chinese word. */
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                onSubmit();
              }
            }}
            placeholder="What do people need?"
            ref={titleRef ?? takeFocus}
            rows={1}
            value={title}
          />
        </div>
        <DetailsEditor
          aria-label="Description"
          className="max-h-[40dvh] min-h-24 overflow-y-auto px-1.5 pb-1"
          holdsOutsideMedia={by !== "team"}
          minimal
          onChange={(next) => onChange({ description: next })}
          onSubmit={onSubmit}
          placeholder="In their words, if you have them. Drop a screenshot here."
          value={description}
        />
      </div>
      <FormRefusal id={problemId}>{problem}</FormRefusal>
    </div>
  );
}
