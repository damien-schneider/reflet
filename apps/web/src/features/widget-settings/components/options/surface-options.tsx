"use client";

import {
  ChatCircle,
  Kanban,
  Lightbulb,
  Megaphone,
} from "@phosphor-icons/react";
import {
  ChatPanel,
  NoChat,
  SupportOffNotice,
} from "@/features/widget-settings/components/chat-panel";
import { FeedbackOptions } from "@/features/widget-settings/components/options/feedback-options";
import { SurfaceRow } from "@/features/widget-settings/components/options/surface-row";
import { TabNote } from "@/features/widget-settings/components/options/tab-note";
import type { WidgetFieldsProps } from "@/features/widget-settings/lib/widget-fields";
import type {
  ChatId,
  LiveChat,
} from "@/features/widget-settings/lib/widget-values";

export type Surface = "chat" | "feedback" | "notes" | "roadmap";

export interface SurfaceProps extends WidgetFieldsProps {
  chat: LiveChat | undefined;
  chats: readonly LiveChat[];
  isSupportOn: boolean;
  onChooseChat: (id: ChatId) => void;
  onSelect: (surface: Surface) => void;
  surface: Surface;
}

const editChat = (
  { chat, onEdit, values }: SurfaceProps,
  edits: Partial<WidgetFieldsProps["values"]["chats"][string]>
) => {
  const current = chat && values.chats[chat._id];
  if (chat && current) {
    onEdit({
      chats: { ...values.chats, [chat._id]: { ...current, ...edits } },
    });
  }
};

/** Everything your app can show, with its switch. */
export function SurfaceList(props: SurfaceProps) {
  const { chat, isReadOnly, onEdit, onSelect, surface, values } = props;
  const row = (id: Surface) => ({
    isReadOnly,
    isSelected: surface === id,
    onSelect: () => onSelect(id),
  });
  return (
    <ul className="flex flex-col gap-1">
      <SurfaceRow
        {...row("feedback")}
        icon={Lightbulb}
        isOn={values.enabled}
        label="Feedback"
        onToggle={(enabled) => onEdit({ enabled })}
      />
      <SurfaceRow
        {...row("chat")}
        icon={ChatCircle}
        isOn={Boolean(chat && values.chats[chat._id]?.isActive)}
        label="Support chat"
        onToggle={
          chat ? (isActive) => editChat(props, { isActive }) : undefined
        }
      />
      <SurfaceRow
        {...row("notes")}
        icon={Megaphone}
        isOn={values.showReleaseNotes}
        label="Release notes"
        onToggle={(showReleaseNotes) => onEdit({ showReleaseNotes })}
      />
      <SurfaceRow
        {...row("roadmap")}
        icon={Kanban}
        isOn={values.showRoadmap}
        label="Roadmap"
        onToggle={(showRoadmap) => onEdit({ showRoadmap })}
      />
    </ul>
  );
}

function ChatSurface(props: SurfaceProps) {
  const { chat, chats, isSupportOn, onChooseChat, values } = props;
  const chatValues = chat && values.chats[chat._id];
  if (!(chat && chatValues)) {
    return <NoChat onCreated={onChooseChat} />;
  }
  return (
    <>
      {isSupportOn ? null : <SupportOffNotice />}
      <ChatPanel
        chat={chat}
        chats={chats}
        onChoose={onChooseChat}
        onEdit={(edits) => editChat(props, edits)}
        values={chatValues}
      />
    </>
  );
}

/** The settings of the surface that is picked in the list. */
export function SurfaceOptions(props: SurfaceProps) {
  switch (props.surface) {
    case "chat":
      return <ChatSurface {...props} />;
    case "feedback":
      return <FeedbackOptions {...props} />;
    default:
      return <TabNote tab={props.surface} />;
  }
}
