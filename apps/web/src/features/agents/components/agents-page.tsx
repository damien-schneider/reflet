"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowUpRight } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { MergeNote } from "@/features/agents/components/setup/merge-note";
import { SetupSteps } from "@/features/agents/components/setup/setup-steps";
import { ActivityPanel } from "@/features/agents/components/work/activity-panel";
import { ClaimsPanel } from "@/features/agents/components/work/claims-panel";
import { QueuePanel } from "@/features/agents/components/work/queue-panel";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsPage } from "@/features/project/components/settings-page";

function LiveWork() {
  const { organizationId } = useProjectContext();
  const work = useQuery(api.feedback.agent_work.list, { organizationId });
  if (!work) {
    return <ListSkeleton label="Loading agent work" shape="table" />;
  }
  return (
    <>
      <ClaimsPanel claims={work.claimed} />
      <QueuePanel requests={work.next} />
      <ActivityPanel work={work.recent} />
    </>
  );
}

export function AgentsPage() {
  return (
    <SettingsPage
      actions={
        <ButtonLink render={<Link href="/docs/cli" />} variant="ghost">
          CLI docs
          <ArrowUpRight aria-hidden="true" />
        </ButtonLink>
      }
      description="Let coding agents pick up feedback, fix it and report back through the Reflet CLI."
      title={PAGE_NAMES["/project/agents"]}
    >
      <div className="grid items-start gap-x-14 gap-y-12 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-7">
          <SetupSteps />
          <MergeNote />
        </div>
        <div className="flex min-w-0 flex-col gap-7">
          <LiveWork />
        </div>
      </div>
    </SettingsPage>
  );
}
