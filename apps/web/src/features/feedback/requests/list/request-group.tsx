"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useAtom } from "jotai";
import { useId } from "react";
import { GroupHead } from "@/components/list/group-head";
import type { RequestListActions } from "@/features/feedback/requests/list/actions/use-request-list-actions";
import type { RequestGroup as Group } from "@/features/feedback/requests/list/group-requests";
import { RequestRow } from "@/features/feedback/requests/list/request-row";
import type { RequestRow as Request } from "@/features/feedback/workspace/types";
import { fullRequestGroupsAtom, openRequestGroupsAtom } from "@/store/requests";

/** Enough to work through, and quick to draw. */
const FIRST_ROWS = 50;

interface RequestGroupProps {
  actions: RequestListActions;
  group: Group<Request>;
  /** Somebody searched or asked for finished requests: nothing is folded. */
  startsOpen: boolean;
}

function GroupRows({ actions, group }: Omit<RequestGroupProps, "startsOpen">) {
  const [fullGroups, setFullGroups] = useAtom(fullRequestGroupsAtom);
  const isFull =
    fullGroups.has(group.id) || group.requests.length <= FIRST_ROWS;
  const shown = isFull ? group.requests : group.requests.slice(0, FIRST_ROWS);
  return (
    <>
      <ul aria-label={group.label} className="flex flex-col">
        {shown.map((request) => (
          <RequestRow actions={actions} key={request._id} request={request} />
        ))}
      </ul>
      {isFull ? null : (
        <Button
          className="self-start sm:ml-4"
          onClick={() => setFullGroups(new Set([...fullGroups, group.id]))}
          variant="quiet"
        >
          Show {group.requests.length - FIRST_ROWS} more
        </Button>
      )}
    </>
  );
}

export function RequestGroup({
  actions,
  group,
  startsOpen,
}: RequestGroupProps) {
  const contentId = useId();
  const [openGroups, setOpenGroups] = useAtom(openRequestGroupsAtom);
  const isOpen = openGroups[group.id] ?? (startsOpen || !group.isDone);
  const isCaughtUp = group.id === "waiting" && group.requests.length === 0;
  if (group.requests.length === 0 && !isCaughtUp) {
    return null;
  }
  return (
    <section className="flex flex-col gap-1">
      {isCaughtUp ? (
        <div className="px-3 sm:px-4">
          <Text size="label" tone="muted">
            Everyone has a first answer.
          </Text>
        </div>
      ) : (
        <GroupHead
          className="px-3 sm:px-4"
          collapse={
            group.isDone
              ? {
                  contentId,
                  isOpen,
                  onToggle: () =>
                    setOpenGroups({ ...openGroups, [group.id]: !isOpen }),
                }
              : undefined
          }
          count={group.requests.length}
          label={group.label}
          note={group.requests.length > 1 ? group.note : undefined}
        />
      )}
      <div className="flex flex-col gap-2" id={contentId}>
        {isOpen ? <GroupRows actions={actions} group={group} /> : null}
      </div>
    </section>
  );
}
