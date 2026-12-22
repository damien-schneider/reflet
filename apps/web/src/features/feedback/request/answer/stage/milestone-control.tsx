"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";
import { useMilestoneActions } from "@/features/roadmap/hooks/milestones/use-milestone-actions";
import type { BoardMilestone } from "@/features/roadmap/lib/board";
import { nearDayLabel } from "@/lib/moment-label";

const AND_LIST = new Intl.ListFormat("en", { type: "conjunction" });

export const milestoneText = (
  milestones: readonly { name: string }[]
): string =>
  milestones.length === 0
    ? "No milestone yet"
    : `In ${AND_LIST.format(milestones.map(({ name }) => name))}`;

interface MilestoneItemsProps {
  actions: ReturnType<typeof useMilestoneActions>;
  milestones: readonly BoardMilestone[] | undefined;
  request: RequestDetail;
}

function MilestoneItems({ actions, milestones, request }: MilestoneItemsProps) {
  const linked = new Set(request.milestones.map(({ _id }) => _id));
  const choices = milestones?.filter(
    ({ _id, status }) => status === "active" || linked.has(_id)
  );
  if (!choices || choices.length === 0) {
    return (
      <DropdownMenuItem disabled>
        {choices ? "No milestones yet" : "Loading milestones…"}
      </DropdownMenuItem>
    );
  }
  return choices.map((milestone) => {
    const isLinked = linked.has(milestone._id);
    return (
      <DropdownMenuCheckboxItem
        checked={isLinked}
        closeOnClick
        key={milestone._id}
        onCheckedChange={() =>
          isLinked
            ? actions.unlink(milestone, request)
            : actions.link(milestone, request._id)
        }
      >
        <span className="min-w-0 flex-1 truncate">{milestone.name}</span>
        {milestone.targetDate === undefined ? null : (
          <Text as="span" size="caption" tone="muted">
            {nearDayLabel(milestone.targetDate)}
          </Text>
        )}
      </DropdownMenuCheckboxItem>
    );
  });
}

interface MilestoneControlProps {
  request: RequestDetail;
  workspace: RequestWorkspace;
}

function MilestoneMenu({ request, workspace }: MilestoneControlProps) {
  const text = milestoneText(request.milestones);
  const actions = useMilestoneActions(workspace.id);
  const milestones = useQuery(api.organizations.milestones.list, {
    organizationId: workspace.id,
  });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={`Milestone: ${text}`}
            className="-my-1 max-w-full shrink justify-start"
            size="sm"
            variant="link"
          >
            <Text as="span" className="truncate" size="label" tone="muted">
              {text}
            </Text>
          </Button>
        }
      />
      <DropdownMenuContent align="start" className="max-w-80 min-w-60">
        <MilestoneItems
          actions={actions}
          milestones={milestones}
          request={request}
        />
        <DropdownMenuSeparator />
        <DropdownMenuItem
          render={
            <Link href={`/dashboard/${workspace.slug}/roadmap/milestones`} />
          }
        >
          Open milestones
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** When it lands. Admins change it right there. */
export function MilestoneControl(props: MilestoneControlProps) {
  return props.workspace.isAdmin ? (
    <MilestoneMenu {...props} />
  ) : (
    milestoneText(props.request.milestones)
  );
}
