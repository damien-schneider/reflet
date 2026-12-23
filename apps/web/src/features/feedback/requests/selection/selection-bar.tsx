"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  DotsThreeIcon,
  GitMergeIcon,
  GlobeSimpleIcon,
  LockSimpleIcon,
  TrashIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useRouter } from "next/navigation";
import { StageMenu } from "@/components/request/stage/stage-menu";
import { useChangeTags } from "@/features/feedback/actions/use-change-tags";
import { OwnerMenu } from "@/features/feedback/properties/owner-menu";
import { TagMenu } from "@/features/feedback/properties/tag-menu";
import { WithRepliesGoingPublic } from "@/features/feedback/properties/with-replies-going-public";
import type { RequestListActions } from "@/features/feedback/requests/list/actions/use-request-list-actions";
import { compareHref } from "@/features/feedback/workspace/request-links";
import type { RequestRow } from "@/features/feedback/workspace/types";
import { useSingleKey } from "@/hooks/use-single-key";

interface SelectionBarProps {
  actions: RequestListActions;
  /** The selected rows, also those a filter hides by now. */
  requests: readonly RequestRow[];
}

const sharedTagIds = (
  requests: readonly RequestRow[]
): ReadonlySet<Id<"tags">> => {
  const [first, ...others] = requests;
  return new Set(
    (first?.tags ?? [])
      .map(({ _id }) => _id)
      .filter((id) =>
        others.every(({ tags }) => tags.some((tag) => tag._id === id))
      )
  );
};

const sharedValue = <Value,>(
  requests: readonly RequestRow[],
  read: (request: RequestRow) => Value
): Value | undefined => {
  const values = new Set(requests.map(read));
  return values.size === 1 ? [...values][0] : undefined;
};

function AdminActions({ actions, requests }: SelectionBarProps) {
  const changeTags = useChangeTags();
  const shortcut = useSingleKey("a");
  return (
    <>
      <OwnerMenu
        {...actions.menuAt("selection", "owner")}
        align="center"
        currentId={sharedValue(
          requests,
          ({ assigneeId }) => assigneeId ?? null
        )}
        onSelect={(owner) => actions.assign(requests, owner)}
        workspaceId={actions.workspace.id}
      >
        <Button aria-keyshortcuts={shortcut} variant="ghost">
          Owner
        </Button>
      </OwnerMenu>
      <TagMenu
        align="center"
        onToggle={(tag, isOn) => changeTags(requests, tag, isOn)}
        selectedIds={sharedTagIds(requests)}
        workspaceId={actions.workspace.id}
      >
        <Button variant="ghost">Tags</Button>
      </TagMenu>
    </>
  );
}

function MoreActions({ actions, requests }: SelectionBarProps) {
  const router = useRouter();
  const [first, second] = requests;
  const { isAdmin, slug } = actions.workspace;
  const canCompare = requests.length === 2 && first && second;
  if (!(isAdmin || canCompare)) {
    return null;
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button aria-label="More for the selection" iconOnly variant="ghost">
            <DotsThreeIcon aria-hidden="true" weight="bold" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" side="top">
        {canCompare ? (
          <DropdownMenuItem
            onClick={() => {
              actions.rememberVisit(first._id);
              router.push(
                compareHref(slug, { firstId: first._id, secondId: second._id })
              );
            }}
          >
            <GitMergeIcon aria-hidden="true" />
            Compare these two
          </DropdownMenuItem>
        ) : null}
        {isAdmin ? (
          <>
            <DropdownMenuItem
              onClick={() => actions.changeAudience(requests, "approved")}
            >
              <GlobeSimpleIcon aria-hidden="true" />
              <WithRepliesGoingPublic
                requests={requests}
                workspace={actions.workspace}
              >
                Show to everyone
              </WithRepliesGoingPublic>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => actions.changeAudience(requests, "internal")}
            >
              <LockSimpleIcon aria-hidden="true" />
              Show to the team only
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={async () => {
                if (await actions.trash(requests)) {
                  actions.deselect(requests);
                }
              }}
              tone="danger"
            >
              <TrashIcon aria-hidden="true" />
              Move to the trash
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Acts on every selected request at once. It floats over the end of the list. */
export function SelectionBar({ actions, requests }: SelectionBarProps) {
  const stageKey = useSingleKey("s");
  if (requests.length === 0) {
    return null;
  }
  return (
    <section
      aria-label="Selected requests"
      className="bg-popover shadow-floating animate-in fade-in slide-in-from-bottom-2 sticky bottom-6 z-(--z-sticky) mx-auto mt-6 flex max-w-full items-center gap-1 rounded-xl py-1.5 ps-4 pe-1.5 duration-(--duration-base) motion-reduce:animate-none"
    >
      <Text
        aria-live="polite"
        as="span"
        className="me-2 whitespace-nowrap"
        numeric
        size="label"
        weight="medium"
      >
        {requests.length} selected
      </Text>
      <StageMenu
        {...actions.menuAt("selection", "stage")}
        align="center"
        currentId={sharedValue(
          requests,
          ({ organizationStatusId }) => organizationStatusId
        )}
        onSelect={(stage) => actions.move(requests, stage)}
        stages={actions.stages}
      >
        <Button aria-keyshortcuts={stageKey} variant="ghost">
          Stage
        </Button>
      </StageMenu>
      {actions.workspace.isAdmin ? (
        <AdminActions actions={actions} requests={requests} />
      ) : null}
      <MoreActions actions={actions} requests={requests} />
      <Button
        aria-keyshortcuts="Escape"
        aria-label="Clear the selection"
        iconOnly
        onClick={actions.clearSelection}
        variant="ghost"
      >
        <XIcon aria-hidden="true" />
      </Button>
    </section>
  );
}
