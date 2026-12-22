"use client";

import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import dynamic from "next/dynamic";
import { useId } from "react";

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

interface RequestFieldsProps extends RequestText {
  onChange: (change: Partial<RequestText>) => void;
  onSubmit: () => void;
  problem: string | null;
}

/** One quiet surface for the title and the details, so writing comes first. */
export function RequestFields({
  description,
  onChange,
  onSubmit,
  problem,
  title,
}: RequestFieldsProps) {
  const problemId = useId();
  return (
    <div className="flex flex-col gap-2">
      <div className="bg-well ring-ring/55 rounded-xl transition-shadow duration-(--duration-fast) ring-inset focus-within:ring-[1.5px]">
        <div className="pt-2">
          <Textarea
            aria-describedby={problem ? problemId : undefined}
            aria-invalid={problem !== null}
            aria-label="What do people need?"
            autoFocus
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
            rows={1}
            value={title}
          />
        </div>
        <DetailsEditor
          className="max-h-[40dvh] min-h-24 overflow-y-auto px-1.5 pb-1"
          minimal
          onChange={(next) => onChange({ description: next })}
          onSubmit={onSubmit}
          placeholder="In their words, if you have them. Drop a screenshot here."
          value={description}
        />
      </div>
      {problem ? (
        <Text id={problemId} role="alert" size="label" tone="danger">
          {problem}
        </Text>
      ) : null}
    </div>
  );
}
