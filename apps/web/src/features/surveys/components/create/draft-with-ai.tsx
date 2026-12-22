"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Label } from "@ctrl-ui/react/ui/label";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { MAX_SURVEY_PROMPT_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useId, useState } from "react";
import type { SurveyBlueprint } from "@/features/surveys/hooks/survey/use-create-survey";
import { useAiDraft } from "@/features/surveys/hooks/use-ai-draft";
import { submitOnModEnter } from "@/lib/mod-enter";
import { submitWith } from "@/lib/submit-with";

interface DraftWithAiProps {
  isDisabled: boolean;
  onDrafted: (blueprint: SurveyBlueprint) => Promise<void>;
  organizationId: Id<"organizations">;
}

/** Say what you want to know, get questions back. They open as a draft to edit. */
export function DraftWithAi({
  isDisabled,
  onDrafted,
  organizationId,
}: DraftWithAiProps) {
  const id = useId();
  const [prompt, setPrompt] = useState("");
  const { draft, isDrafting, problem } = useAiDraft(
    organizationId,
    ({ description, questions, title }) =>
      onDrafted({ description, questions, title, triggerType: "manual" })
  );
  const canDraft = Boolean(prompt.trim()) && !isDrafting && !isDisabled;

  const submit = () => {
    if (canDraft) {
      draft(prompt.trim());
    }
  };

  return (
    <form className="flex flex-col gap-2" onSubmit={submitWith(submit)}>
      <Label htmlFor={id}>What do you want to learn?</Label>
      <Textarea
        aria-describedby={`${id}-status`}
        aria-invalid={problem ? true : undefined}
        disabled={isDrafting}
        id={id}
        maxLength={MAX_SURVEY_PROMPT_LENGTH}
        onChange={(event) => setPrompt(event.target.value)}
        onKeyDown={submitOnModEnter}
        placeholder="Why trial users don’t upgrade. Ask unhappy people what’s missing."
        rows={3}
        value={prompt}
      />
      <div className="flex items-center gap-4">
        <Text
          aria-live="polite"
          as="p"
          className="min-w-0 flex-1 text-pretty"
          id={`${id}-status`}
          size="label"
          tone={problem ? "danger" : "muted"}
        >
          {problem ??
            (isDrafting
              ? "Writing your questions…"
              : "AI writes the questions. You edit them before anyone sees them.")}
        </Text>
        <Button disabled={!canDraft} type="submit" variant="solid">
          {isDrafting ? <Spinner data-icon="inline-start" size="xs" /> : null}
          Draft it
        </Button>
      </div>
    </form>
  );
}
