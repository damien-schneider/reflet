"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { RelativeAge } from "@/components/list/relative-age";
import { PersonAvatar } from "@/components/person/person-avatar";
import type { RowMenuProps } from "@/features/inbox/components/list/rows/row-actions";
import { RowActions } from "@/features/inbox/components/list/rows/row-actions";
import type {
  ConversationId,
  InboxRow,
  TeamMember,
} from "@/features/inbox/lib/inbox-types";
import {
  conversationName,
  conversationPerson,
} from "@/features/inbox/lib/person/conversation-person";
import type { RowLine } from "@/features/inbox/lib/row-line";
import { rowLine } from "@/features/inbox/lib/row-line";

function RowText({ line, subject }: { line: RowLine; subject?: string }) {
  return (
    <Text
      as="span"
      className="block min-w-0 flex-1 truncate"
      size="label"
      tone={line.tone === "danger" ? "danger" : "muted"}
    >
      {line.tone === "danger" ? (
        <span className="sr-only">{subject}</span>
      ) : null}
      <span className={cn(line.tone === "prose" && "text-prose")}>
        {subject && line.tone !== "danger" ? (
          <>
            <span className="text-prose">{subject}</span>
            {" · "}
          </>
        ) : null}
        {line.prefix ? (
          <span className={cn(line.prefix === "Draft" && "text-warning-text")}>
            {line.prefix}:{" "}
          </span>
        ) : null}
        {line.text}
      </span>
    </Text>
  );
}

function RowHead({ isUnread, row }: { isUnread: boolean; row: InboxRow }) {
  return (
    <span className="flex items-center gap-2">
      <span className="flex min-w-0 flex-1 items-center gap-1.5">
        <Text
          as="span"
          className="min-w-0 truncate"
          weight={isUnread ? "semibold" : "medium"}
        >
          {conversationName(row)}
        </Text>
        {isUnread ? (
          <span className="bg-ochre size-1.5 shrink-0 rounded-full">
            <span className="sr-only">Unread</span>
          </span>
        ) : null}
      </span>
      <RelativeAge
        at={row.lastMessageAt}
        className="shrink-0 pointer-fine:group-hover/row:hidden pointer-fine:group-has-focus-visible/row:hidden pointer-fine:group-has-data-popup-open/row:hidden"
        size="caption"
      />
    </span>
  );
}

function AssigneeFace({ member }: { member: TeamMember }) {
  return (
    <span className="shrink-0 pointer-fine:group-hover/row:hidden pointer-fine:group-has-focus-visible/row:hidden pointer-fine:group-has-data-popup-open/row:hidden">
      <PersonAvatar person={{ ...member, avatarUrl: member.image }} size={18} />
      <span className="sr-only">Assigned to {member.name || member.email}</span>
    </span>
  );
}

export interface ConversationRowProps {
  assignee?: TeamMember;
  draft: string;
  href: string;
  isOpen: boolean;
  menu: Omit<RowMenuProps, "row">;
  onOpen: (id: ConversationId) => void;
  row: InboxRow;
}

/** Keeps the open row in sight while J and K walk through a long list. */
function useRevealWhenOpen(isOpen: boolean) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (isOpen) {
      ref.current?.scrollIntoView({ block: "nearest" });
    }
  }, [isOpen]);
  return ref;
}

/** Who it is, who spoke last and what is wrong, in two lines. */
export function ConversationRow({
  assignee,
  draft,
  href,
  isOpen,
  menu,
  onOpen,
  row,
}: ConversationRowProps) {
  const ref = useRevealWhenOpen(isOpen);
  const isUnread = row.adminUnreadCount > 0;

  return (
    <div className="group/row relative">
      <Link
        aria-current={isOpen ? "true" : undefined}
        className={cn(
          "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 outline-offset-[-2px] transition-colors duration-(--duration-fast)",
          isOpen ? "bg-selected" : "group-hover/row:bg-hover"
        )}
        href={href}
        onNavigate={(event) => {
          event.preventDefault();
          onOpen(row._id);
        }}
        prefetch={false}
        ref={ref}
      >
        <PersonAvatar person={conversationPerson(row)} size={32} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 pointer-coarse:pr-8 pointer-fine:group-hover/row:pr-14 pointer-fine:group-has-focus-visible/row:pr-14 pointer-fine:group-has-data-popup-open/row:pr-14">
          <RowHead isUnread={isUnread} row={row} />
          <span className="flex items-center gap-2">
            <RowText line={rowLine(row, draft)} subject={row.subject} />
            {assignee ? <AssigneeFace member={assignee} /> : null}
          </span>
        </span>
      </Link>
      <RowActions row={row} {...menu} />
    </div>
  );
}
