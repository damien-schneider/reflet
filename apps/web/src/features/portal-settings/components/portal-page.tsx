"use client";

import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { PreviewPage } from "@/components/page/preview-page";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import { SectionBar } from "@/features/dashboard/components/section-bar";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { PortalForm } from "@/features/portal-settings/components/portal-form";
import { PortalPreview } from "@/features/portal-settings/components/portal-preview";
import { useSavePortal } from "@/features/portal-settings/hooks/use-save-portal";
import type { PortalValues } from "@/features/portal-settings/lib/portal-values";
import {
  canSavePortal,
  toPortalDraft,
  toPortalValues,
} from "@/features/portal-settings/lib/portal-values";
import { useProjectContext } from "@/features/project/components/project-context";
import { SaveActions } from "@/features/project/components/save/save-actions";
import { SaveNotice } from "@/features/project/components/save/save-notice";
import { useSettingsDraft } from "@/features/project/hooks/use-settings-draft";
import { BASE_URL } from "@/lib/seo-config";
import { portalDraftsAtom } from "@/store/settings-drafts";

const TITLE = PAGE_NAMES["/project/portal"];
const PREVIEW_LABEL = "Draft preview";

interface PortalEditorProps {
  address: string;
  isPro: boolean;
  saved: PortalValues;
  savedColor?: string;
  workspaceName: string;
}

function PortalEditor({
  address,
  isPro,
  saved,
  savedColor,
  workspaceName,
}: PortalEditorProps) {
  const { isAdmin, organizationId, orgSlug } = useProjectContext();
  const draft = useSettingsDraft({
    drafts: portalDraftsAtom,
    onSave: useSavePortal(),
    organizationId,
    saved,
  });

  return (
    <PreviewPage
      bar={
        <SectionBar
          actions={
            isAdmin ? (
              <SaveActions
                canSave={canSavePortal(draft.values, isPro)}
                draft={draft}
                name="Portal changes"
              />
            ) : null
          }
          isAdmin={isAdmin}
          orgSlug={orgSlug}
        />
      }
      preview={
        <PortalPreview
          address={address}
          draft={toPortalDraft(draft.values, isPro)}
          orgSlug={orgSlug}
        />
      }
      previewLabel={PREVIEW_LABEL}
      title={TITLE}
    >
      {isAdmin ? null : (
        <ReadOnlyNotice
          membersHref={`/dashboard/${orgSlug}/project/members`}
          toDo="change the portal"
        />
      )}
      <SaveNotice draft={draft} />
      <PortalForm
        isPro={isPro}
        isReadOnly={!isAdmin}
        onEdit={draft.set}
        savedColor={savedColor}
        values={draft.values}
        workspaceName={workspaceName}
      />
    </PreviewPage>
  );
}

function PortalSkeleton() {
  const { isAdmin, orgSlug } = useProjectContext();
  return (
    <PreviewPage
      bar={<SectionBar isAdmin={isAdmin} orgSlug={orgSlug} />}
      preview={null}
      previewLabel={PREVIEW_LABEL}
      title={TITLE}
    >
      <div aria-busy="true" className="flex flex-col gap-6">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    </PreviewPage>
  );
}

export function PortalPage() {
  const { organizationId, orgSlug } = useProjectContext();
  const workspace = useQuery(api.organizations.queries.getBySlug, {
    slug: orgSlug,
  });
  const portal = useQuery(api.organizations.portal_settings.get, {
    organizationId,
  });
  const billing = useQuery(api.billing.queries.getStatus, { organizationId });
  const domain = useQuery(api.domains.queries.getDomainStatus, {
    organizationId,
  });

  if (!(workspace && portal) || billing === undefined) {
    return <PortalSkeleton />;
  }

  const isPro = billing?.tier === "pro";
  const hasOwnDomain =
    domain?.customDomain && domain.customDomainStatus === "active";

  return (
    <PortalEditor
      address={
        hasOwnDomain
          ? `${domain.customDomain}`
          : `${new URL(BASE_URL).host}/${orgSlug}`
      }
      isPro={isPro}
      saved={toPortalValues(workspace, portal)}
      savedColor={
        workspace.role === null ? undefined : workspace.savedPrimaryColor
      }
      workspaceName={workspace.name}
    />
  );
}
