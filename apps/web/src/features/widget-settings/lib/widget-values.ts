import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { WidgetConfig } from "@reflet/backend/convex/organizations/widget_config";
import type { FunctionReturnType } from "convex/server";
import type { ChatConfig } from "@/features/widget-settings/lib/widget-draft";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/branding";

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

export const DEFAULT_WELCOME = "Hi there! How can we help you?";
const DEFAULT_Z_INDEX = 9999;

const toChatValues = ({ isActive, settings }: LiveChat): ChatValues => ({
  autoOpen: settings?.autoOpen ?? false,
  greetingMessage: settings?.greetingMessage ?? "",
  isActive,
  position: settings?.position ?? "bottom-right",
  primaryColor: settings?.primaryColor ?? DEFAULT_PRIMARY_COLOR,
  showLauncher: settings?.showLauncher ?? true,
  welcomeMessage: settings?.welcomeMessage ?? DEFAULT_WELCOME,
  zIndex: settings?.zIndex ?? DEFAULT_Z_INDEX,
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

/** A chat needs a greeting: an empty one cannot be saved. */
export const hasInvalidChat = (values: WidgetValues): boolean =>
  Object.values(values.chats).some((chat) => !chat.welcomeMessage.trim());

export const conversationsSentence = ({
  conversationCount,
  hasMoreConversations,
}: Pick<LiveChat, "conversationCount" | "hasMoreConversations">): string => {
  const count = `${conversationCount.toLocaleString("en")}${hasMoreConversations ? "+" : ""}`;
  return `${count} ${count === "1" ? "conversation" : "conversations"} so far`;
};
