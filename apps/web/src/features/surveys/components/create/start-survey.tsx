"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { DraftWithAi } from "@/features/surveys/components/create/draft-with-ai";
import {
  BLANK_KEY,
  TemplateRows,
} from "@/features/surveys/components/create/template-rows";
import type { CreateSurveyOptions } from "@/features/surveys/hooks/survey/use-create-survey";
import {
  BLANK_SURVEY,
  blueprintOf,
  useCreateSurvey,
} from "@/features/surveys/hooks/survey/use-create-survey";

/** The three ways to a first question. Each opens the editor on a saved draft. */
export function StartSurvey(props: CreateSurveyOptions) {
  const { create, pendingKey } = useCreateSurvey(props);

  return (
    <div className="flex flex-col gap-7">
      <DraftWithAi
        isDisabled={pendingKey !== null}
        isOpen={props.isOpen}
        onDrafted={(blueprint) => create("ai", blueprint)}
        organizationId={props.organizationId}
      />
      <div className="flex flex-col gap-2.5">
        <Text as="p" size="label" tone="muted" weight="medium">
          Or start from one that works
        </Text>
        <TemplateRows
          onPickBlank={() => create(BLANK_KEY, BLANK_SURVEY)}
          onPickTemplate={(template) =>
            create(template.id, blueprintOf(template))
          }
          pendingKey={pendingKey}
        />
      </div>
    </div>
  );
}
