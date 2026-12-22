"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { ReachMenu } from "@/features/inbox/components/channels/reach-menu";
import { FirstMessage } from "@/features/inbox/components/list/first-message";
import { InboxList } from "@/features/inbox/components/list/inbox-list";
import type { ConversationActions } from "@/features/inbox/hooks/use-conversation-actions";
import type { InboxList as InboxListData } from "@/features/inbox/hooks/use-inbox-list";
import type { InboxNavigation } from "@/features/inbox/hooks/use-inbox-location";
import type { InboxLocation } from "@/features/inbox/lib/inbox-location";
import type {
  ConversationId,
  InboxTeam,
} from "@/features/inbox/lib/inbox-types";

interface InboxListPaneProps {
  actions: ConversationActions;
  hrefFor: (change: Partial<InboxLocation>) => string;
  list: InboxListData;
  navigation: InboxNavigation;
  onClearSearch: () => void;
  onOpen: (id: ConversationId) => void;
  search: string;
  team: InboxTeam;
}

/** Everything under the head of the list pane. */
export function InboxListPane({
  actions,
  hrefFor,
  list,
  navigation,
  onClearSearch,
  onOpen,
  search,
  team: { members, organization, viewerId },
}: InboxListPaneProps) {
  const summary = useQuery(api.support.inbox.summary.get, {
    organizationId: organization._id,
  });
  if (list.isNew) {
    return <FirstMessage organization={organization} />;
  }
  return (
    <InboxList
      closedHref={hrefFor({
        conversationId: null,
        isWritingEmail: false,
        view: "closed",
      })}
      foot={
        <ReachMenu
          organizationId={organization._id}
          orgSlug={organization.slug}
        />
      }
      hrefFor={(conversationId) =>
        hrefFor({ conversationId, isWritingEmail: false })
      }
      list={list}
      members={members}
      menu={{ actions, viewerId }}
      navigation={navigation}
      onClearSearch={onClearSearch}
      onOpen={onOpen}
      openId={navigation.isWritingEmail ? null : list.openId}
      search={search}
      summary={summary}
    />
  );
}
