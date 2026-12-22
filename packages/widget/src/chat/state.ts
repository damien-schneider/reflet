import type { ChatConfig, Message, Team } from "../api/types";

/** What this visitor wrote and Reflet has not confirmed yet. */
export interface Outgoing {
  body: string;
  files: File[];
  id: string;
  status: "failed" | "sending";
}

/**
 * `unasked`: nothing was sent yet, so there is nothing to reply to.
 * `known`: an address is on file, and this page can't tell if it is confirmed.
 */
export type EmailStep =
  "asking" | "confirming" | "failed" | "known" | "saving" | "saved" | "unasked";

export interface ChatState {
  config: ChatConfig;
  draft: string;
  email: string;
  emailStep: EmailStep;
  /** Why the last file was not added. */
  fileError: string | null;
  files: File[];
  hasConversation: boolean;
  isOpen: boolean;
  messages: Message[];
  messagesStatus: "failed" | "loading" | "ready";
  outgoing: Outgoing[];
  team: Team | null;
  unreadCount: number;
}

export const startingState = (config: ChatConfig): ChatState => ({
  config,
  draft: "",
  email: "",
  emailStep: "unasked",
  fileError: null,
  files: [],
  hasConversation: false,
  isOpen: false,
  messages: [],
  messagesStatus: "loading",
  outgoing: [],
  team: null,
  unreadCount: 0,
});
