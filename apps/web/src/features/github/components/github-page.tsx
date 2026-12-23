"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useSearchParams } from "next/navigation";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { Notice } from "@/components/state/notice";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import {
  NotConnected,
  OwnerLeft,
} from "@/features/github/components/connection/not-connected";
import { RepositorySection } from "@/features/github/components/connection/repository-section";
import { IssuesSection } from "@/features/github/components/sync/issues-section";
import { ReleasesSection } from "@/features/github/components/sync/releases-section";
import { RequestsSection } from "@/features/github/components/sync/requests-section";
import {
  CONNECT_PROBLEM_PARAM,
  connectProblemText,
} from "@/features/github/lib/connect-problem";
import type { GitHubStatus } from "@/features/github/lib/github-connection";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsPage } from "@/features/project/components/settings-page";

const SUMMARY = "Your repository and your board, kept in step.";

function SyncSections({ status }: { status: GitHubStatus }) {
  const { organizationId } = useProjectContext();
  const issueSync = useQuery(
    api.integrations.github.issues.getIssueSyncStatus,
    { organizationId }
  );
  const stages = useQuery(api.organizations.statuses.list, { organizationId });
  if (!(issueSync && stages)) {
    return <ListSkeleton label="Loading what syncs" shape="table" />;
  }
  return (
    <>
      <ReleasesSection status={status} />
      <IssuesSection stages={stages} state={issueSync} />
      <RequestsSection stages={stages} state={issueSync} />
    </>
  );
}

function GitHubContent({ status }: { status: GitHubStatus }) {
  if (status.isOwnerLeft) {
    return <OwnerLeft />;
  }
  if (!status.isConnected) {
    return <NotConnected />;
  }
  return (
    <>
      <RepositorySection status={status} />
      {status.hasRepository ? <SyncSections status={status} /> : null}
    </>
  );
}

/** The way to GitHub ended early. */
function ConnectNotice() {
  const problem = connectProblemText(
    useSearchParams().get(CONNECT_PROBLEM_PARAM)
  );
  return problem ? <Notice tone="limit">{problem}</Notice> : null;
}

export function GitHubPage() {
  const { organizationId } = useProjectContext();
  const status = useQuery(api.integrations.github.queries.getConnectionStatus, {
    organizationId,
  });

  return (
    <SettingsPage description={SUMMARY} title={PAGE_NAMES["/project/github"]}>
      <ConnectNotice />
      {status ? (
        <GitHubContent status={status} />
      ) : (
        <ListSkeleton label="Loading the GitHub connection" shape="table" />
      )}
    </SettingsPage>
  );
}
