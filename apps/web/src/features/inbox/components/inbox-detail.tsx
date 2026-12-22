"use client";

import { CheckCircleIcon, TrayIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/state/empty-state";
import { NobodyWroteYet } from "@/features/inbox/components/channels/nobody-wrote-yet";
import {
  ConversationGone,
  ConversationPane,
} from "@/features/inbox/components/conversation/conversation-pane";
import { ConversationSkeleton } from "@/features/inbox/components/conversation/conversation-skeleton";
import { NewEmailPane } from "@/features/inbox/components/new-email/new-email-pane";
import type { ConversationActions } from "@/features/inbox/hooks/use-conversation-actions";
import type { InboxList } from "@/features/inbox/hooks/use-inbox-list";
import type { InboxNavigation } from "@/features/inbox/hooks/use-inbox-location";
import type { InboxTeam } from "@/features/inbox/lib/inbox-types";

/** Nothing is open: everybody was answered, or people have to pick one. */
function NothingOpen({
  groups,
  view,
}: Pick<InboxList, "groups"> & Pick<InboxNavigation, "view">) {
  const isAnswered =
    view === "active" && !groups?.some(({ id }) => id === "waiting");
  return (
    <EmptyState
      className="flex-1"
      description={
        isAnswered
          ? "New messages show up in the list."
          : "Pick a conversation, or press J to open the next one."
      }
      icon={
        isAnswered ? (
          <CheckCircleIcon aria-hidden="true" />
        ) : (
          <TrayIcon aria-hidden="true" />
        )
      }
      title={isAnswered ? "Everybody has an answer" : "No conversation open"}
    />
  );
}

export interface InboxDetailProps {
  actions: ConversationActions;
  list: InboxList;
  navigation: InboxNavigation;
  profileHref: string;
  team: InboxTeam;
}

/** The right side: one conversation, a new email, or a calm nothing. */
export function InboxDetail({
  actions,
  list,
  navigation,
  profileHref,
  team,
}: InboxDetailProps) {
  if (navigation.isWritingEmail) {
    return (
      <NewEmailPane
        onLeave={() => navigation.replace({ isWritingEmail: false })}
        onStarted={(conversationId) =>
          navigation.replace({ conversationId, isWritingEmail: false })
        }
        organization={team.organization}
      />
    );
  }
  const leave = () =>
    navigation.replace({ conversationId: null, isProfileOpen: false });
  if (list.isLinkBroken) {
    return <ConversationGone onLeave={leave} />;
  }
  if (list.openId) {
    return (
      <ConversationPane
        actions={actions}
        conversationId={list.openId}
        onLeave={leave}
        onOpenProfile={() => navigation.go({ isProfileOpen: true })}
        profileHref={profileHref}
        team={team}
      />
    );
  }
  if (list.groups === undefined || navigation.conversationId !== null) {
    return <ConversationSkeleton />;
  }
  return list.isNew ? (
    <NobodyWroteYet organization={team.organization} />
  ) : (
    <NothingOpen groups={list.groups} view={navigation.view} />
  );
}
