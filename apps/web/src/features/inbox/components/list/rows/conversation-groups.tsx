"use client";

import { useAtomValue } from "jotai";
import { domMax, LazyMotion, m } from "motion/react";
import { useId } from "react";
import { GroupHead } from "@/components/list/group-head";
import { ConversationRow } from "@/features/inbox/components/list/rows/conversation-row";
import type { RowMenuProps } from "@/features/inbox/components/list/rows/row-actions";
import type { InboxGroup } from "@/features/inbox/lib/inbox-groups";
import type {
  ConversationId,
  InboxRow,
  TeamMember,
} from "@/features/inbox/lib/inbox-types";
import { conversationDraftsAtom } from "@/store/inbox-drafts";

/** Measuring hundreds of rows on every message costs more than it tells. */
const MAX_ANIMATED_ROWS = 60;
const MOVE = { duration: 0.28, ease: [0.16, 1, 0.3, 1] } as const;

export interface ConversationGroupsProps {
  hrefFor: (id: ConversationId) => string;
  members: readonly TeamMember[];
  menu: Omit<RowMenuProps, "row">;
  onOpen: (id: ConversationId) => void;
  openId: ConversationId | null;
}

interface GroupProps extends ConversationGroupsProps {
  group: InboxGroup<InboxRow>;
  isAnimated: boolean;
  isNamedByView: boolean;
}

function ConversationGroup({
  group,
  hrefFor,
  isAnimated,
  isNamedByView,
  members,
  menu,
  onOpen,
  openId,
}: GroupProps) {
  const headingId = useId();
  const drafts = useAtomValue(conversationDraftsAtom);
  return (
    <section
      aria-label={isNamedByView ? group.label : undefined}
      aria-labelledby={isNamedByView ? undefined : headingId}
    >
      {isNamedByView ? null : (
        <GroupHead
          className="px-3 pt-2 pb-1"
          count={group.rows.length}
          id={headingId}
          label={group.label}
        />
      )}
      <ul className="flex flex-col gap-0.5">
        {group.rows.map((row) => (
          <m.li
            key={row._id}
            layout={isAnimated ? "position" : false}
            layoutId={isAnimated ? row._id : undefined}
            transition={MOVE}
          >
            <ConversationRow
              assignee={members.find(({ id }) => id === row.assignedTo)}
              draft={row._id === openId ? "" : (drafts[row._id]?.reply ?? "")}
              href={hrefFor(row._id)}
              isOpen={row._id === openId}
              menu={menu}
              onOpen={onOpen}
              row={row}
            />
          </m.li>
        ))}
      </ul>
    </section>
  );
}

/** A new message moves its row to the top, and people can see it travel. */
export function ConversationGroups({
  groups,
  ...props
}: ConversationGroupsProps & {
  groups: readonly InboxGroup<InboxRow>[];
  isNamedByView: boolean;
}) {
  const rowCount = groups.reduce((sum, { rows }) => sum + rows.length, 0);
  return (
    <LazyMotion features={domMax} strict>
      <div className="flex flex-col gap-3">
        {groups.map((group) => (
          <ConversationGroup
            group={group}
            isAnimated={rowCount <= MAX_ANIMATED_ROWS}
            key={group.id}
            {...props}
          />
        ))}
      </div>
    </LazyMotion>
  );
}
