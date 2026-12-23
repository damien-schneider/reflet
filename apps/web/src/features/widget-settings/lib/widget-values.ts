import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { WidgetConfig } from "@reflet/backend/convex/organizations/widget_config";
import {
  CHAT_DEFAULTS,
  DEFAULT_PRIMARY_COLOR,
} from "@reflet/backend/convex/widget/defaults";
import type { FunctionReturnType } from "convex/server";
import type { ChatConfig } from "@/features/widget-settings/lib/widget-draft";
import { toHexColor } from "@/lib/color-utils";
import { countText } from "@/lib/count-words";

export type LiveChat = FunctionReturnType<typeof api.widget.admin.list>[number];
export type ChatId = Id<"widgets">;

/** A live chat, as its fields hold it. */
export interface ChatValues {
  autoOpen: boolean;
  greetingMessage: string;
  isActive: boolean;
  position: ChatConfig["position"];
  primaryColor: string;
  showLauncher: boolean;
  welcomeMessage: string;
  zIndex: number;
}

/** Everything the Widgets page edits and saves together. */
export interface WidgetValues extends Omit<WidgetConfig, "label"> {
  chats: Readonly<Record<string, ChatValues>>;
  label: string;
}

const toChatValues = ({ isActive, settings }: LiveChat): ChatValues => ({
  autoOpen: settings?.autoOpen ?? CHAT_DEFAULTS.autoOpen,
  greetingMessage: settings?.greetingMessage ?? "",
  isActive,
  position: settings?.position ?? CHAT_DEFAULTS.position,
  primaryColor: settings?.primaryColor ?? DEFAULT_PRIMARY_COLOR,
  showLauncher: settings?.showLauncher ?? CHAT_DEFAULTS.showLauncher,
  welcomeMessage: settings?.welcomeMessage ?? CHAT_DEFAULTS.welcomeMessage,
  zIndex: settings?.zIndex ?? CHAT_DEFAULTS.zIndex,
});

export const toWidgetValues = (
  config: WidgetConfig,
  chats: readonly LiveChat[]
): WidgetValues => ({
  ...config,
  chats: Object.fromEntries(
    chats.map((chat) => [chat._id, toChatValues(chat)])
  ),
  label: config.label ?? "",
});

/** The chat as visitors would get it once saved. */
export const toChatConfig = (
  values: ChatValues,
  about: Pick<
    ChatConfig,
    "hideBranding" | "organizationLogo" | "organizationName" | "widgetId"
  >
): ChatConfig => {
  const { isActive: _isActive, greetingMessage, ...look } = values;
  return {
    ...look,
    ...about,
    greetingMessage: greetingMessage.trim() || undefined,
  };
};

export const toWidgetConfig = (values: WidgetValues): WidgetConfig => {
  const { chats: _chats, label, ...config } = values;
  return { ...config, label: label.trim() || null };
};

/** A chat needs a greeting and a real color to be saved. */
export const hasInvalidChat = (values: WidgetValues): boolean =>
  Object.values(values.chats).some(
    ({ primaryColor, welcomeMessage }) =>
      !(welcomeMessage.trim() && toHexColor(primaryColor))
  );

export const conversationsSentence = ({
  conversationCount,
  hasMoreConversations,
}: Pick<LiveChat, "conversationCount" | "hasMoreConversations">): string => {
  const count = countText({
    count: conversationCount,
    isPartial: hasMoreConversations,
  });
  return `${count} ${count === "1" ? "conversation" : "conversations"} so far`;
};
