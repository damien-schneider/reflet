"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { FlagBanner, Plus } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useId, useState } from "react";
import { GroupHead } from "@/components/list/group-head";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { RowCard } from "@/components/list/rows/row-card";
import { Page } from "@/components/page/page-frame";
import { TopBar } from "@/components/page/top-bar";
import { EmptyState } from "@/components/state/empty-state";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import {
  PAGE_NAMES,
  pageLink,
} from "@/features/dashboard/lib/navigation/page-names";
import {
  EditMilestoneDialog,
  NewMilestoneDialog,
} from "@/features/roadmap/components/milestones/milestone-form-dialog";
import { MilestoneRow } from "@/features/roadmap/components/milestones/milestone-row";
import type { MilestoneActions } from "@/features/roadmap/hooks/milestones/use-milestone-actions";
import { useMilestoneActions } from "@/features/roadmap/hooks/milestones/use-milestone-actions";
import type { BoardMilestone } from "@/features/roadmap/lib/board";
import type { MilestoneGroup } from "@/features/roadmap/lib/milestones/milestone-time";
import {
  groupMilestones,
  milestonesSentence,
} from "@/features/roadmap/lib/milestones/milestone-time";
import { useOpenRecord } from "@/hooks/use-open-record";

function MilestoneSection({
  actions,
  base,
  group,
  onEdit,
}: {
  actions: MilestoneActions | null;
  base: string;
  group: MilestoneGroup;
  onEdit: (milestone: BoardMilestone) => void;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <GroupHead count={group.milestones.length} id={id} label={group.label} />
      <RowCard label={group.label}>
        {group.milestones.map((milestone) => (
          <MilestoneRow
            actions={actions}
            base={base}
            key={milestone._id}
            milestone={milestone}
            onEdit={onEdit}
          />
        ))}
      </RowCard>
    </section>
  );
}

function NoMilestones({ onCreate }: { onCreate?: () => void }) {
  return (
    <EmptyState
      action={
        onCreate ? (
          <Button onClick={onCreate} variant="solid">
            Plan your first milestone
          </Button>
        ) : undefined
      }
      description="A milestone is a name, a date and the requests that ship together. You see at a glance if it will make it."
      icon={<FlagBanner aria-hidden="true" />}
      title="No milestones yet"
    />
  );
}

const TITLE = PAGE_NAMES["/roadmap/milestones"];

interface MilestonesPageProps {
  isAdmin: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
}

export function MilestonesPage({
  isAdmin,
  organizationId,
  orgSlug,
}: MilestonesPageProps) {
  const [isCreating, setIsCreating] = useState(false);
  const milestones = useQuery(api.organizations.milestones.list, {
    organizationId,
  });
  const editing = useOpenRecord(milestones ?? []);
  const allActions = useMilestoneActions(organizationId);
  const actions = isAdmin ? allActions : null;
  const base = `/dashboard/${orgSlug}`;
  const roadmap = pageLink(orgSlug, "/roadmap");

  return (
    <Page
      actions={
        isAdmin ? (
          <Button onClick={() => setIsCreating(true)} variant="solid">
            <Plus aria-hidden="true" />
            New milestone
          </Button>
        ) : null
      }
      bar={<TopBar back={roadmap} crumbs={[roadmap, { label: TITLE }]} />}
      summary={milestones ? milestonesSentence(milestones) : null}
      title={TITLE}
    >
      <div className="flex flex-1 flex-col gap-8">
        {isAdmin ? null : (
          <ReadOnlyNotice
            membersHref={`${base}/project/members`}
            toDo="change milestones"
          />
        )}
        {milestones === undefined ? (
          <ListSkeleton label="Loading milestones" rows={4} shape="table" />
        ) : null}
        {milestones?.length === 0 ? (
          <NoMilestones
            onCreate={isAdmin ? () => setIsCreating(true) : undefined}
          />
        ) : null}
        {groupMilestones(milestones ?? []).map((group) => (
          <MilestoneSection
            actions={actions}
            base={base}
            group={group}
            key={group.id}
            onEdit={editing.open}
          />
        ))}
      </div>
      <NewMilestoneDialog
        isOpen={isCreating}
        onOpenChange={setIsCreating}
        onSave={allActions.create}
      />
      <EditMilestoneDialog editing={editing} onSave={allActions.edit} />
    </Page>
  );
}
