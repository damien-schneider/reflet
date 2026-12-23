"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Form } from "@ctrl-ui/react/ui/form";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { MAX_SURVEY_PROMPT_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useState } from "react";
import { FormField } from "@/components/ui/form/form-field";
import { useProblems } from "@/components/ui/form/use-problems";
import type { SurveyBlueprint } from "@/features/surveys/hooks/survey/use-create-survey";
import { useAiDraft } from "@/features/surveys/hooks/use-ai-draft";
import { submitOnModEnter } from "@/lib/mod-enter";
import { submitWith } from "@/lib/submit-with";

interface DraftWithAiProps {
  isDisabled: boolean;
  isOpen?: boolean;
  onDrafted: (blueprint: SurveyBlueprint) => Promise<void>;
  organizationId: Id<"organizations">;
}

/** Say what you want to know, get questions back. They open as a draft to edit. */
export function DraftWithAi({
  isDisabled,
  isOpen,
  onDrafted,
  organizationId,
}: DraftWithAiProps) {
  const [prompt, setPrompt] = useState("");
  const { draft, isDrafting, problem } = useAiDraft({
    isOpen,
    onDrafted: ({ description, questions, title }) =>
      onDrafted({ description, questions, title, triggerType: "manual" }),
    organizationId,
  });
  const { errors, isReady } = useProblems({
    prompt: prompt.trim() ? null : "Say what you want to learn first.",
  });
  const isBusy = isDrafting || isDisabled;

  const submit = () => {
    if (!isBusy && isReady()) {
      draft(prompt.trim());
    }
  };

  return (
    <Form className="gap-2" errors={errors} onSubmit={submitWith(submit)}>
      <FormField label="What do you want to learn?" name="prompt">
        <Textarea
          disabled={isDrafting}
          maxLength={MAX_SURVEY_PROMPT_LENGTH}
          onChange={(event) => setPrompt(event.target.value)}
          onKeyDown={submitOnModEnter}
          placeholder="Why trial users don’t upgrade. Ask unhappy people what’s missing."
          rows={3}
          value={prompt}
        />
      </FormField>
      <div className="flex items-center gap-4">
        <Text
          aria-live="polite"
          as="p"
          className="min-w-0 flex-1 text-pretty"
          size="label"
          tone={problem ? "danger" : "muted"}
        >
          {problem ??
            (isDrafting
              ? "Writing your questions…"
              : "AI writes the questions. You edit them before anyone sees them.")}
        </Text>
        <Button
          disabled={isBusy}
          focusableWhenDisabled
          type="submit"
          variant="solid"
        >
          {isDrafting ? <Spinner data-icon="inline-start" size="xs" /> : null}
          Draft it
        </Button>
      </div>
    </Form>
  );
}
