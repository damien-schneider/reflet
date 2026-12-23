"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { ClosedLink } from "@/features/inbox/components/list/closed-link";
import { InboxListEmpty } from "@/features/inbox/components/list/inbox-list-empty";
import type { ConversationGroupsProps } from "@/features/inbox/components/list/rows/conversation-groups";
import { ConversationGroups } from "@/features/inbox/components/list/rows/conversation-groups";
import type { InboxList as InboxListData } from "@/features/inbox/hooks/use-inbox-list";
import { LISTED_CONVERSATIONS } from "@/features/inbox/hooks/use-inbox-list";
import type { InboxNavigation } from "@/features/inbox/hooks/use-inbox-location";
import { isNamedByView } from "@/features/inbox/lib/inbox-groups";
import { EVERYONE } from "@/features/inbox/lib/inbox-location";
import type { InboxSummary } from "@/features/inbox/lib/inbox-types";
import { countOf } from "@/lib/count-words";

interface InboxListProps extends ConversationGroupsProps {
  closedHref: string;
  foot: ReactNode;
  list: InboxListData;
  navigation: InboxNavigation;
  onClearSearch: () => void;
  search: string;
  summary: InboxSummary | null | undefined;
}

/** Said once, at the top, when only customers have something to do. */
function QueueClear() {
  return (
    <div className="px-3 pt-2 pb-3">
      <Text size="label" tone="muted">
        Nobody is waiting for you.
      </Text>
    </div>
  );
}

function CountStatus({ groups }: Pick<InboxListData, "groups">) {
  const count = groups?.reduce((sum, { rows }) => sum + rows.length, 0);
  return (
    <p className="sr-only" role="status">
      {count === undefined ? "" : countOf(count, "conversation")}
    </p>
  );
}

function InboxListBody({
  list: { groups, isCut },
  navigation,
  onClearSearch,
  search,
  ...rows
}: Omit<InboxListProps, "closedHref" | "foot" | "summary">) {
  if (!groups) {
    return <ListSkeleton label="Loading conversations" shape="message" />;
  }
  if (groups.length === 0) {
    return (
      <InboxListEmpty
        location={navigation}
        onClearSearch={onClearSearch}
        onShowEveryone={() => navigation.replace({ owner: EVERYONE })}
        search={search}
      />
    );
  }
  const isQueueClear =
    search === "" &&
    navigation.view === "active" &&
    navigation.owner === EVERYONE &&
    !groups.some(({ id }) => id === "waiting");
  return (
    <>
      {isQueueClear ? <QueueClear /> : null}
      <ConversationGroups
        groups={groups}
        isNamedByView={isNamedByView(groups, navigation.view)}
        {...rows}
      />
      {isCut ? (
        <div className="px-3 pt-3">
          <Text size="label" tone="muted">
            The newest {LISTED_CONVERSATIONS} are listed.
          </Text>
        </div>
      ) : null}
    </>
  );
}

export function InboxList({
  closedHref,
  foot,
  summary,
  ...body
}: InboxListProps) {
  const showsClosedLink =
    body.list.groups !== undefined &&
    body.navigation.view === "active" &&
    body.search === "";
  return (
    <>
      <CountStatus groups={body.list.groups} />
      <InboxListBody {...body} />
      {showsClosedLink ? (
        <ClosedLink href={closedHref} summary={summary} />
      ) : null}
      <div className="mt-auto pt-6">{foot}</div>
    </>
  );
}
