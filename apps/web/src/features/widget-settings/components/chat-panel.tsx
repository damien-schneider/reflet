"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { DropdownMenuItem } from "@ctrl-ui/react/ui/dropdown-menu";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { CodeSnippet } from "@/components/developer/code-snippet";
import { TextMenu } from "@/components/list/text-menu";
import { Notice } from "@/components/state/notice";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { useProjectContext } from "@/features/project/components/project-context";
import { ChatOptions } from "@/features/widget-settings/components/options/chat-options";
import { useChatActions } from "@/features/widget-settings/hooks/use-chat-actions";
import type {
  ChatId,
  ChatValues,
  LiveChat,
} from "@/features/widget-settings/lib/widget-values";
import { BASE_URL } from "@/lib/seo-config";

const FIRST_CHAT_NAME = "Support chat";

const embedCode = (widgetId: string) => `<script
  src="${BASE_URL}/widget/reflet-widget.v1.js"
  data-widget-id="${widgetId}"
></script>`;

const conversations = (count: number): string =>
  `${count} ${count === 1 ? "conversation" : "conversations"} so far`;

export function NoChat({ onCreated }: { onCreated: (id: ChatId) => void }) {
  const { isAdmin } = useProjectContext();
  const { create } = useChatActions();
  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = async () => {
    setIsAdding(true);
    const id = await create(FIRST_CHAT_NAME);
    setIsAdding(false);
    if (id) {
      onCreated(id);
    }
  };

  return (
    <div className="flex flex-col items-start gap-3">
      <Text as="p" className="text-pretty" tone="muted">
        {isAdmin
          ? "People write to your team from your site, and it lands in the Inbox."
          : "Admins set up the support chat. Its messages land in the Inbox."}
      </Text>
      {isAdmin ? (
        <Button
          disabled={isAdding}
          focusableWhenDisabled
          onClick={handleAdd}
          variant="surface"
        >
          <Plus aria-hidden="true" />
          Add a support chat
        </Button>
      ) : null}
    </div>
  );
}

/** The chat stays hidden on every site while support is off: say why here. */
export function SupportOffNotice() {
  const { turnOnSupport } = useChatActions();
  return (
    <Notice
      action={
        <Button onClick={turnOnSupport} variant="surface">
          Turn on support
        </Button>
      }
      tone="limit"
    >
      Support is off, so the chat stays hidden on your sites.
    </Notice>
  );
}

function ChatChooser({
  chats,
  onChoose,
  selected,
}: {
  chats: readonly LiveChat[];
  onChoose: (id: ChatId) => void;
  selected: LiveChat;
}) {
  const { create } = useChatActions();
  const handleAdd = async () => {
    const id = await create(`${FIRST_CHAT_NAME} ${chats.length + 1}`);
    if (id) {
      onChoose(id);
    }
  };
  return (
    <div className="-ms-2 flex items-center justify-between gap-2">
      <TextMenu
        align="start"
        footer={
          <DropdownMenuItem onClick={handleAdd}>
            <Plus aria-hidden="true" />
            Add another chat
          </DropdownMenuItem>
        }
        label="Chat"
        onValueChange={(id) => {
          const chat = chats.find(({ _id }) => _id === id);
          if (chat) {
            onChoose(chat._id);
          }
        }}
        options={chats.map(({ _id, name }) => ({ label: name, value: _id }))}
        value={selected._id}
      />
      <Text size="label" tone="muted">
        {conversations(selected.conversationCount)}
      </Text>
    </div>
  );
}

function DeleteChat({ chat }: { chat: LiveChat }) {
  const { remove } = useChatActions();
  const [isAsking, setIsAsking] = useState(false);
  return (
    <div className="flex">
      <Button
        className="[--cui-button-padding-inline:0px]"
        onClick={() => setIsAsking(true)}
        tone="danger"
        variant="quiet"
      >
        Delete this chat
      </Button>
      <DestructiveConfirmDialog
        confirmLabel="Delete chat"
        description="The tag stops working on every site that has it. Conversations stay in your Inbox."
        onConfirm={() => remove(chat._id)}
        onOpenChange={setIsAsking}
        open={isAsking}
        title={`Delete ${chat.name}?`}
      />
    </div>
  );
}

interface ChatPanelProps {
  chat: LiveChat;
  chats: readonly LiveChat[];
  onChoose: (id: ChatId) => void;
  onEdit: (edits: Partial<ChatValues>) => void;
  values: ChatValues;
}

export function ChatPanel({
  chat,
  chats,
  onChoose,
  onEdit,
  values,
}: ChatPanelProps) {
  return (
    <div className="flex flex-col gap-5">
      <ChatChooser chats={chats} onChoose={onChoose} selected={chat} />
      <ChatOptions chat={values} onEdit={onEdit} />
      <CodeSnippet
        code={embedCode(chat.widgetId)}
        copyLabel="Copy the chat tag"
        title="In the HTML of every page"
      />
      <DeleteChat chat={chat} />
    </div>
  );
}
