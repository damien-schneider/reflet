"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { ProductIcon } from "@/components/brand/product-icon";
import { GroupHead } from "@/components/list/group-head";
import { EmptyState } from "@/components/state/empty-state";
import { SurveyRow } from "@/features/surveys/components/list/survey-row";
import type { SurveyActions } from "@/features/surveys/hooks/survey/use-survey-actions";
import type { SurveyListItem } from "@/features/surveys/lib/list/survey-groups";
import { groupSurveys } from "@/features/surveys/lib/list/survey-groups";
import type { SurveyStatusFilter } from "@/store/surveys";

interface SurveyGroupsProps {
  actions: SurveyActions | null;
  filter: SurveyStatusFilter;
  onShowAll: () => void;
  orgSlug: string;
  surveys: readonly SurveyListItem[];
}

const NOTHING_WORDS: Record<SurveyStatusFilter, string> = {
  active: "No survey is live",
  all: "No surveys yet",
  closed: "No survey is closed",
  draft: "No drafts",
  paused: "No survey is paused",
};

/** Surveys by what they need: answers to read, a draft to finish, a decision. */
export function SurveyGroups({
  actions,
  filter,
  onShowAll,
  orgSlug,
  surveys,
}: SurveyGroupsProps) {
  const groups = groupSurveys(surveys).filter(
    ({ status }) => filter === "all" || status === filter
  );

  if (groups.length === 0) {
    return (
      <EmptyState
        action={
          <Button onClick={onShowAll} variant="surface">
            Show all surveys
          </Button>
        }
        icon={<ProductIcon name="surveys" />}
        title={NOTHING_WORDS[filter]}
      />
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {groups.map(({ label, status, surveys: inGroup }) => (
        <section
          aria-labelledby={`surveys-${status}`}
          className="flex flex-col gap-2"
          key={status}
        >
          <GroupHead
            count={inGroup.length}
            id={`surveys-${status}`}
            label={label}
          />
          <ul className="flex flex-col">
            {inGroup.map((survey) => (
              <SurveyRow
                actions={actions}
                key={survey._id}
                orgSlug={orgSlug}
                survey={survey}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
