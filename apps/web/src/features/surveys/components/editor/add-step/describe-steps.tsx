"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { Label } from "@ctrl-ui/react/ui/label";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowUp } from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { MAX_SURVEY_PROMPT_LENGTH } from "@reflet/backend/convex/shared/constants";
import type { QuestionDraft } from "@reflet/backend/convex/surveys/lib/ai_draft_schema";
import { useId, useState } from "react";
import { useAiDraft } from "@/features/surveys/hooks/use-ai-draft";
import { submitWith } from "@/lib/submit-with";

interface DescribeStepsProps {
  isOpen?: boolean;
  onDrafted: (drafts: QuestionDraft[]) => Promise<void>;
  organizationId: Id<"organizations">;
}

/** One sentence can become several questions, branches included. */
export function DescribeSteps({
  isOpen,
  onDrafted,
  organizationId,
}: DescribeStepsProps) {
  const id = useId();
  const [prompt, setPrompt] = useState("");
  const { draft, isDrafting, problem } = useAiDraft({
    isOpen,
    onDrafted: ({ questions }) => onDrafted(questions),
    organizationId,
  });
  const canDraft = Boolean(prompt.trim()) && !isDrafting;

  const submit = () => {
    if (canDraft) {
      draft(prompt.trim());
    }
  };

  return (
    <form
      className="border-line mt-1 flex flex-col gap-1.5 border-t px-2 pt-3 pb-1"
      onSubmit={submitWith(submit)}
    >
      <Label htmlFor={id}>Or describe what to ask</Label>
      <InputGroup>
        <Input
          aria-describedby={`${id}-status`}
          aria-invalid={problem ? true : undefined}
          disabled={isDrafting}
          id={id}
          maxLength={MAX_SURVEY_PROMPT_LENGTH}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Ask unhappy people what’s missing"
          value={prompt}
        />
        <InputGroupAddon>
          <Button
            aria-label="Write the questions"
            disabled={!canDraft}
            focusableWhenDisabled
            iconOnly
            size="xs"
            type="submit"
            variant="ghost"
          >
            {isDrafting ? <Spinner size="xs" /> : <ArrowUp aria-hidden />}
          </Button>
        </InputGroupAddon>
      </InputGroup>
      <Text
        aria-live="polite"
        as="p"
        className="text-pretty"
        id={`${id}-status`}
        size="label"
        tone={problem ? "danger" : "muted"}
      >
        {problem ??
          (isDrafting
            ? "Writing your questions…"
            : "AI writes them. You edit them.")}
      </Text>
    </form>
  );
}
