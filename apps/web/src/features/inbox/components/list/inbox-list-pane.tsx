"use client";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@ctrl-ui/react/ui/empty";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ctrl-ui/react/ui/tabs";
import { MagnifyingGlass } from "@phosphor-icons/react";
import type { ComponentProps, ReactNode } from "react";
import { useRef } from "react";
import { InboxConversationList } from "@/features/inbox/components/list/inbox-conversation-list";
import { ConversationRowsSkeleton } from "@/features/inbox/components/list/inbox-panel-skeleton";
import type { InboxConversation } from "@/features/inbox/hooks/use-inbox";
import type { InboxView } from "@/features/inbox/lib/inbox-views";
import { INBOX_VIEWS } from "@/features/inbox/lib/inbox-views";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";

type ListProps = ComponentProps<typeof InboxConversationList>;

interface InboxListPaneProps {
  list: Omit<ListProps, "conversations"> & {
    conversations: InboxConversation[] | undefined;
  };
  newEmail: ReactNode;
  search: { onChange: (query: string) => void; query: string };
  views: { current: InboxView; onChange: (view: InboxView) => void };
}

export function InboxListPane({
  list,
  newEmail,
  search,
  views,
}: InboxListPaneProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  useKeyboardShortcuts({ "/": () => searchInputRef.current?.focus() });

  return (
    <Tabs<InboxView>
      className="flex h-full min-h-0 flex-col"
      onValueChange={views.onChange}
      value={views.current}
    >
      <div className="flex flex-col gap-2 px-3 pb-3">
        {newEmail}
        <TabsList
          aria-label="Conversation views"
          className="w-full [--cui-tabs-trigger-padding-inline:calc(var(--spacing)*2)]"
          size="sm"
        >
          {INBOX_VIEWS.map((view) => (
            <TabsTab className="flex-1" key={view.id} value={view.id}>
              {view.label}
            </TabsTab>
          ))}
        </TabsList>
        <InputGroup size="sm">
          <InputGroupAddon>
            <MagnifyingGlass
              aria-hidden
              className="text-muted-foreground size-4"
            />
          </InputGroupAddon>
          <Input
            aria-keyshortcuts="/"
            aria-label="Search conversations"
            autoComplete="off"
            onChange={(event) => search.onChange(event.target.value)}
            placeholder="Search name, email, subject…"
            ref={searchInputRef}
            spellCheck={false}
            type="search"
            value={search.query}
          />
        </InputGroup>
      </div>
      <TabsPanel
        className="min-h-0 flex-1 overflow-y-auto"
        value={views.current}
      >
        <ListBody list={list} search={search} views={views} />
      </TabsPanel>
    </Tabs>
  );
}

function ListBody({
  list,
  search,
  views,
}: Omit<InboxListPaneProps, "newEmail">) {
  const { conversations, ...listProps } = list;

  if (conversations === undefined) {
    return (
      <div role="status">
        <span className="sr-only">Loading conversations…</span>
        <ConversationRowsSkeleton />
      </div>
    );
  }

  if (conversations.length === 0) {
    const trimmedQuery = search.query.trim();
    const view = INBOX_VIEWS.find((entry) => entry.id === views.current);
    return (
      <Empty className="m-3">
        <EmptyHeader>
          <EmptyTitle>
            {trimmedQuery ? "No matches" : view?.empty.title}
          </EmptyTitle>
          <EmptyDescription>
            {trimmedQuery
              ? `Nothing in ${view?.label ?? "this view"} matches “${trimmedQuery}”.`
              : view?.empty.description}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return <InboxConversationList conversations={conversations} {...listProps} />;
}
