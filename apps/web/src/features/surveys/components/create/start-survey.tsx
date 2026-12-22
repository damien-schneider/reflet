"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { DraftWithAi } from "@/features/surveys/components/create/draft-with-ai";
import {
  BLANK_KEY,
  TemplateRows,
} from "@/features/surveys/components/create/template-rows";
import {
  BLANK_SURVEY,
  blueprintOf,
  useCreateSurvey,
} from "@/features/surveys/hooks/survey/use-create-survey";

export interface StartSurveyProps {
  organizationId: Id<"organizations">;
  orgSlug: string;
}

/** The three ways to a first question. Each opens the editor on a saved draft. */
export function StartSurvey({ organizationId, orgSlug }: StartSurveyProps) {
  const { create, pendingKey } = useCreateSurvey({ organizationId, orgSlug });

  return (
    <div className="flex flex-col gap-7">
      <DraftWithAi
        isDisabled={pendingKey !== null}
        onDrafted={(blueprint) => create("ai", blueprint)}
        organizationId={organizationId}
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
