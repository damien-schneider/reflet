"use client";

import { useSetAtom } from "jotai";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SplitPage } from "@/components/page/split-page";
import { PanelBoundary } from "@/components/state/panel-boundary";
import { InboxDetail } from "@/features/inbox/components/inbox-detail";
import { InboxListPane } from "@/features/inbox/components/inbox-list-pane";
import { InboxListHead } from "@/features/inbox/components/list/inbox-list-head";
import { OwnerMenu } from "@/features/inbox/components/list/owner-menu";
import { InboxProfile } from "@/features/inbox/components/person/inbox-profile";
import { useConversationActions } from "@/features/inbox/hooks/use-conversation-actions";
import { useInboxList } from "@/features/inbox/hooks/use-inbox-list";
import { useInboxLocation } from "@/features/inbox/hooks/use-inbox-location";
import { useOpenFirst } from "@/features/inbox/hooks/use-open-first";
import { isNamedByView, neighbourOf } from "@/features/inbox/lib/inbox-groups";
import type { InboxLocation } from "@/features/inbox/lib/inbox-location";
import { inboxQuery } from "@/features/inbox/lib/inbox-location";
import type {
  ConversationId,
  InboxTeam,
} from "@/features/inbox/lib/inbox-types";
import { INBOX_SHORTCUTS } from "@/features/inbox/lib/shortcut-list";
import { SendingPausedNotice } from "@/features/support-email/components/sending-paused-notice";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { usePageShortcuts } from "@/hooks/use-page-shortcuts";
import { heldUnreadAtom } from "@/store/inbox-drafts";

const LIST_LABEL = "Conversations";

function useInboxWorkspace({ organization, viewerId }: InboxTeam) {
  const pathname = usePathname();
  const navigation = useInboxLocation();
  const [search, setSearch] = useState("");
  const releaseUnread = useSetAtom(heldUnreadAtom);
  const query = search.trim();
  const list = useInboxList({
    location: navigation,
    organizationId: organization._id,
    search: query,
    viewerId,
  });
  const actions = useConversationActions({
    groups: list.groups,
    navigation,
  });
  useOpenFirst({ isSearching: query !== "", list, navigation });

  const show = (how: "go" | "replace", conversationId: ConversationId) => {
    releaseUnread(null);
    navigation[how]({ conversationId, isWritingEmail: false });
  };
  const step = (offset: -1 | 1) => {
    const next = neighbourOf(list.groups ?? [], list.openId, offset);
    if (next && next._id !== list.openId) {
      show("replace", next._id);
    }
  };
  usePageShortcuts(INBOX_SHORTCUTS);
  useKeyboardShortcuts({ j: () => step(1), k: () => step(-1) });

  return {
    actions,
    hrefFor: (change: Partial<InboxLocation>) =>
      `${pathname}${inboxQuery({ ...navigation, ...change })}`,
    list,
    navigation,
    open: (id: ConversationId) => show("go", id),
    query,
    search,
    setSearch,
  };
}

type Workspace = ReturnType<typeof useInboxWorkspace>;

function WorkspaceHead({
  team: { members, viewerId },
  workspace: { list, navigation, search, setSearch },
}: {
  team: InboxTeam;
  workspace: Workspace;
}) {
  const groups = list.groups ?? [];
  return (
    <InboxListHead
      canSearch={!list.isNew}
      count={
        isNamedByView(groups, navigation.view)
          ? groups[0]?.rows.length
          : undefined
      }
      isClosedView={navigation.view === "closed"}
      onLeaveClosed={() =>
        navigation.go({ conversationId: null, view: "active" })
      }
      onSearch={setSearch}
      onWriteEmail={() => navigation.go({ isWritingEmail: true })}
      ownerMenu={
        list.isNew ? null : (
          <OwnerMenu
            members={members}
            onChange={(owner) => navigation.replace({ owner })}
            rows={list.everyone}
            value={navigation.owner}
            viewerId={viewerId}
          />
        )
      }
      search={search}
    />
  );
}

/** Beside the conversation, or over it where there is no room. */
const profileAside = (
  { hrefFor, list, navigation }: Workspace,
  organization: InboxTeam["organization"]
) => {
  if (!(navigation.isProfileOpen && list.openId)) {
    return;
  }
  const close = () => navigation.replace({ isProfileOpen: false });
  return {
    content: (
      <PanelBoundary key={list.openId} subject="This profile">
        <InboxProfile
          conversationId={list.openId}
          hrefForConversation={(conversationId) => hrefFor({ conversationId })}
          onClose={close}
          organization={organization}
        />
      </PanelBoundary>
    ),
    label: "Profile",
    onOpenChange: (isOpen: boolean) => {
      if (!isOpen) {
        close();
      }
    },
    open: true,
  };
};

/** The list, what is open, and who they are. The address remembers all three. */
export function InboxWorkspace({ team }: { team: InboxTeam }) {
  const workspace = useInboxWorkspace(team);
  const { actions, hrefFor, list, navigation, open, query, setSearch } =
    workspace;
  return (
    <SplitPage
      aside={profileAside(workspace, team.organization)}
      list={
        <InboxListPane
          actions={actions}
          hrefFor={hrefFor}
          list={list}
          navigation={navigation}
          onClearSearch={() => setSearch("")}
          onOpen={open}
          search={query}
          team={team}
        />
      }
      listHead={<WorkspaceHead team={team} workspace={workspace} />}
      listLabel={LIST_LABEL}
      onBack={() =>
        navigation.replace({
          conversationId: null,
          isProfileOpen: false,
          isWritingEmail: false,
        })
      }
      showDetail={
        navigation.isWritingEmail || navigation.conversationId !== null
      }
    >
      <div className="@container/detail flex min-h-0 min-w-0 flex-1 flex-col">
        <SendingPausedNotice organizationId={team.organization._id} />
        <InboxDetail
          actions={actions}
          list={list}
          navigation={navigation}
          profileHref={hrefFor({ isProfileOpen: true })}
          team={team}
        />
      </div>
    </SplitPage>
  );
}
