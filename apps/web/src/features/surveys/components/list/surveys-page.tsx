"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { ProductIcon } from "@/components/brand/product-icon";
import { ListSkeleton } from "@/components/list/list-skeleton";
import type { TextMenuOption } from "@/components/list/text-menu";
import { TextMenu } from "@/components/list/text-menu";
import { Page } from "@/components/page/page-frame";
import { EmptyState } from "@/components/state/empty-state";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { NewSurveyDialog } from "@/features/surveys/components/create/new-survey-dialog";
import { StartSurvey } from "@/features/surveys/components/create/start-survey";
import { SurveyGroups } from "@/features/surveys/components/list/survey-groups";
import { useFocusAfterDelete } from "@/features/surveys/hooks/survey/use-focus-after-delete";
import { useSurveyActions } from "@/features/surveys/hooks/survey/use-survey-actions";
import { useStatusFilter } from "@/features/surveys/hooks/use-status-filter";
import type { SurveyListItem } from "@/features/surveys/lib/list/survey-groups";
import {
  groupSurveys,
  listSummary,
} from "@/features/surveys/lib/list/survey-groups";
import type { SurveyStatusFilter } from "@/store/surveys";

interface SurveysPageProps {
  isAdmin: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
}

const filterOptions = (
  surveys: readonly SurveyListItem[]
): TextMenuOption<SurveyStatusFilter>[] => [
  { count: surveys.length, label: "All surveys", value: "all" },
  ...groupSurveys(surveys).map((group) => ({
    count: group.surveys.length,
    label: group.label,
    value: group.status,
  })),
];

export function SurveysSkeleton() {
  return (
    <Page summary={null} title={PAGE_NAMES["/surveys"]}>
      <ListSkeleton
        className="-mx-4"
        label="Loading surveys"
        rows={3}
        shape="request"
      />
    </Page>
  );
}

function NoSurveys({ isAdmin, organizationId, orgSlug }: SurveysPageProps) {
  return isAdmin ? (
    <div className="w-full max-w-160">
      <StartSurvey organizationId={organizationId} orgSlug={orgSlug} />
    </div>
  ) : (
    <EmptyState
      description="Surveys your admins make show up here, with what people answered."
      icon={<ProductIcon name="surveys" />}
      title="No surveys yet"
    />
  );
}

function SurveyList({
  filter,
  onShowAll,
  surveys,
  ...props
}: SurveysPageProps & {
  filter: SurveyStatusFilter;
  onShowAll: () => void;
  surveys: readonly SurveyListItem[];
}) {
  const { actions, listRef } = useFocusAfterDelete(
    surveys,
    useSurveyActions(props.orgSlug)
  );
  return (
    <div
      className="flex flex-1 flex-col outline-none"
      ref={listRef}
      tabIndex={-1}
    >
      {surveys.length === 0 ? (
        <NoSurveys {...props} />
      ) : (
        <SurveyGroups
          actions={props.isAdmin ? actions : null}
          filter={filter}
          onShowAll={onShowAll}
          orgSlug={props.orgSlug}
          surveys={surveys}
        />
      )}
    </div>
  );
}

/** Every survey of the workspace, the live ones first. */
export function SurveysPage(props: SurveysPageProps) {
  const { isAdmin, organizationId, orgSlug } = props;
  const surveys = useQuery(api.surveys.queries.list, { organizationId });
  const [filter, setFilter] = useStatusFilter();

  if (!surveys) {
    return <SurveysSkeleton />;
  }
  const options = filterOptions(surveys);
  const canFilter = options.length > 2 || filter !== "all";

  return (
    <Page
      actions={
        surveys.length > 0 ? (
          <>
            {canFilter ? (
              <TextMenu
                label="Show"
                onValueChange={setFilter}
                options={options}
                value={filter}
              />
            ) : null}
            {isAdmin ? (
              <NewSurveyDialog
                organizationId={organizationId}
                orgSlug={orgSlug}
              />
            ) : null}
          </>
        ) : null
      }
      summary={listSummary(surveys)}
      title={PAGE_NAMES["/surveys"]}
    >
      {isAdmin ? null : (
        <ReadOnlyNotice
          className="mb-6"
          membersHref={`/dashboard/${orgSlug}/project/members`}
          toDo="make or change a survey"
        />
      )}
      <SurveyList
        {...props}
        filter={filter}
        onShowAll={() => setFilter("all")}
        surveys={surveys}
      />
    </Page>
  );
}
