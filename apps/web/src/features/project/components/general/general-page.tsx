"use client";

import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import type { GeneralFieldProps } from "@/features/project/components/general/general-field-props";
import { IdentityFields } from "@/features/project/components/general/identity-fields";
import { QuietRequestFields } from "@/features/project/components/general/quiet-request-fields";
import { RequestDefaultsFields } from "@/features/project/components/general/request-defaults-fields";
import { VisibilityFields } from "@/features/project/components/general/visibility-fields";
import { useProjectContext } from "@/features/project/components/project-context";
import { SaveActions } from "@/features/project/components/save/save-actions";
import { SaveNotice } from "@/features/project/components/save/save-notice";
import {
  SettingsPage,
  SettingsSection,
} from "@/features/project/components/settings-page";
import { useSaveGeneral } from "@/features/project/hooks/use-save-general";
import { useSettingsDraft } from "@/features/project/hooks/use-settings-draft";
import { hasChanges } from "@/features/project/lib/draft-changes";
import type { GeneralValues } from "@/features/project/lib/general-values";
import {
  findGeneralErrors,
  toGeneralValues,
} from "@/features/project/lib/general-values";
import type { WorkspaceStage } from "@/lib/stage";
import { generalDraftsAtom } from "@/store/settings-drafts";

const TITLE = PAGE_NAMES["/project/general"];
const SUMMARY =
  "What your workspace is called, who sees it and what happens to a new request.";

function GeneralSections({
  fields,
  isAddressRefused,
  stages,
}: {
  fields: GeneralFieldProps;
  isAddressRefused: boolean;
  stages: readonly WorkspaceStage[];
}) {
  const { orgSlug } = useProjectContext();
  return (
    <>
      <SettingsSection
        description="Customers see both on your portal and in emails."
        layout="beside"
        title="Name and address"
      >
        <IdentityFields {...fields} isAddressRefused={isAddressRefused} />
      </SettingsSection>
      <SettingsSection
        description="A private portal keeps everything inside the team."
        layout="beside"
        title="Who can see it"
      >
        <VisibilityFields {...fields} />
      </SettingsSection>
      <SettingsSection
        description="From the portal, the widget or the API."
        layout="beside"
        title="New requests"
      >
        <RequestDefaultsFields
          {...fields}
          roadmapHref={`/dashboard/${orgSlug}/roadmap`}
          stages={stages}
        />
      </SettingsSection>
      <SettingsSection
        description="Shipped, closed and merged requests are never touched."
        layout="beside"
        title="Quiet requests"
      >
        <QuietRequestFields {...fields} />
      </SettingsSection>
    </>
  );
}

function GeneralForm({
  saved,
  stages,
}: {
  saved: GeneralValues;
  stages: readonly WorkspaceStage[];
}) {
  const { isAdmin, organizationId, orgSlug } = useProjectContext();
  const draft = useSettingsDraft({
    drafts: generalDraftsAtom,
    onSave: useSaveGeneral(saved),
    organizationId,
    saved,
  });
  const errors = findGeneralErrors(draft.values);
  const fields: GeneralFieldProps = {
    errors,
    isReadOnly: !isAdmin,
    onEdit: draft.set,
    values: draft.values,
  };

  return (
    <SettingsPage
      barActions={
        isAdmin ? (
          <SaveActions
            canSave={!hasChanges(errors)}
            draft={draft}
            name="Your changes"
          />
        ) : null
      }
      description={SUMMARY}
      title={TITLE}
    >
      {isAdmin ? null : (
        <ReadOnlyNotice
          membersHref={`/dashboard/${orgSlug}/project/members`}
          toDo="change these settings"
        />
      )}
      <SaveNotice draft={draft} />
      <GeneralSections
        fields={fields}
        isAddressRefused={
          draft.status === "failed" && (draft.error ?? "").includes("address")
        }
        stages={stages}
      />
    </SettingsPage>
  );
}

export function GeneralPage() {
  const { organizationId, orgSlug } = useProjectContext();
  const workspace = useQuery(api.organizations.queries.getBySlug, {
    slug: orgSlug,
  });
  const stale = useQuery(api.feedback.stale.getSettings, { organizationId });
  const stages = useQuery(api.organizations.statuses.list, { organizationId });

  if (!(workspace && stale && stages)) {
    return (
      <SettingsPage description={SUMMARY} title={TITLE}>
        <div aria-busy="true" className="flex flex-col gap-10">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      </SettingsPage>
    );
  }

  return (
    <GeneralForm
      saved={toGeneralValues(workspace, stale.settings)}
      stages={stages}
    />
  );
}
