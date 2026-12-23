"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { SlidersHorizontal } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { StepList } from "@/components/developer/step-list";
import { Notice } from "@/components/state/notice";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { AddWidgetStep } from "@/features/in-app/components/install/add-widget-step";
import { IdentityStep } from "@/features/in-app/components/install/identity-step";
import { LiveStep } from "@/features/in-app/components/install/live-step";
import { useInstallKey } from "@/features/in-app/hooks/use-install-key";
import {
  installSummary,
  siteToOpen,
} from "@/features/in-app/lib/install-state";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsPage } from "@/features/project/components/settings-page";

function PrivateNotice({ base, isAdmin }: { base: string; isAdmin: boolean }) {
  return (
    <Notice
      action={
        isAdmin ? (
          <ButtonLink
            render={<Link href={`${base}/project/general`} />}
            variant="surface"
          >
            Change who can see it
          </ButtonLink>
        ) : undefined
      }
    >
      Your portal is private, so the script tag widget stays hidden. Reports
      from the React widget still arrive.
    </Notice>
  );
}

export function InstallPage() {
  const { isAdmin, organizationId, orgSlug } = useProjectContext();
  const base = `/dashboard/${orgSlug}`;
  const installKey = useInstallKey({ isAdmin, organizationId });
  const status = useQuery(api.feedback.install_status.get, { organizationId });
  const workspace = useQuery(api.organizations.queries.getBySlug, {
    slug: orgSlug,
  });
  const isSeen = Boolean(status?.lastSeen ?? status?.firstReport);

  return (
    <SettingsPage
      actions={
        <ButtonLink
          render={<Link href={`${base}/project/widgets`} />}
          variant="ghost"
        >
          <SlidersHorizontal aria-hidden="true" />
          Widget settings
        </ButtonLink>
      }
      description={
        status === undefined ? null : installSummary(status ?? undefined)
      }
      title={PAGE_NAMES["/in-app"]}
    >
      {workspace?.isPublic === false ? (
        <PrivateNotice base={base} isAdmin={isAdmin} />
      ) : null}
      <StepList
        steps={[
          {
            content: (
              <AddWidgetStep
                installKey={installKey}
                keysHref={`${base}/project/api-keys`}
              />
            ),
            id: "add",
            isDone: isSeen,
            line: "Your coding agent reads the codebase and puts it in the right file. Or run one command in the project folder.",
            title: "Add the widget",
          },
          {
            content: <LiveStep status={status ?? null} />,
            id: "check",
            isDone: Boolean(status?.firstReport),
            line: `Open ${siteToOpen(status?.expectedHost ?? null)}, click Feedback and send anything. This page notices by itself.`,
            title: "Check it’s live",
          },
          {
            content: <IdentityStep />,
            id: "identity",
            line: "Optional, and it changes what people can do. Sign on your server so nobody can post as someone else.",
            title: "Say who is signed in",
          },
        ]}
      />
    </SettingsPage>
  );
}
