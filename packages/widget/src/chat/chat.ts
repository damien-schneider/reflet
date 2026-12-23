import { addFiles } from "@reflet/widget-core/dom/files";
import type { ChatApi } from "../api/chat-api";
import type { ChatConfig, Message } from "../api/types";
import { Polling } from "./polling";
import type { ChatState, Outgoing } from "./state";
import { startingState } from "./state";

const OPEN_POLL_MS = 5000;
/** A closed chat only shows how many replies wait. */
const CLOSED_POLL_MS = 15_000;

export const FILES = {
  kind: "a picture or a PDF",
  most: 10,
  types: {
    "application/pdf": "PDF",
    "image/gif": "GIF",
    "image/jpeg": "JPEG",
    "image/png": "PNG",
    "image/webp": "WebP",
  },
};

interface ChatParams {
  api: ChatApi;
  config: ChatConfig;
  onChange: () => void;
  /** The team wrote something new while the chat is open. */
  onReply: (message: Message) => void;
}

/** One conversation between a visitor and the team. */
export class Chat {
  state: ChatState;
  private readonly api: ChatApi;
  private readonly onChange: () => void;
  private readonly onReply: (message: Message) => void;
  private readonly polling = new Polling(() => this.poll());
  /** Messages leave one after the other, so they arrive in the order they were written. */
  private deliveries = Promise.resolve();
  private messagesRequest = 0;
  private sentCount = 0;
  private isTeamLoaded = false;
  private readId: string | undefined;

  constructor({ api, config, onChange, onReply }: ChatParams) {
    this.api = api;
    this.onChange = onChange;
    this.onReply = onReply;
    this.state = startingState(config);
  }

  /** Finds the conversation of an earlier visit. */
  async resume(): Promise<void> {
    const conversation = await this.api.getConversation().catch(() => null);
    if (conversation) {
      this.set({
        emailStep: conversation.guestEmail ? "known" : "asking",
        hasConversation: true,
      });
      this.keepUp();
      await this.poll();
    } else {
      this.set({ messagesStatus: "ready" });
    }
  }

  open(): void {
    this.set({ isOpen: true });
    if (!this.isTeamLoaded) {
      this.loadTeam();
    }
    this.keepUp();
    if (this.state.hasConversation) {
      this.refresh();
    }
  }

  close(): void {
    this.set({ isOpen: false });
    this.keepUp();
  }

  destroy(): void {
    this.polling.destroy();
  }

  /** Keeps what is typed, for when the panel is drawn again. */
  write(words: Partial<Pick<ChatState, "draft" | "email">>): void {
    this.state = { ...this.state, ...words };
  }

  attach(files: Iterable<File>): void {
    const { error, files: all } = addFiles(this.state.files, files, FILES);
    this.set({ fileError: error, files: all });
  }

  detach(index: number): void {
    this.set({
      fileError: null,
      files: this.state.files.filter((_, position) => position !== index),
    });
  }

  send(): void {
    const body = this.state.draft.trim();
    const { files } = this.state;
    if (!body && files.length === 0) {
      return;
    }
    this.sentCount += 1;
    const message: Outgoing = {
      body,
      files,
      id: `outgoing-${this.sentCount}`,
      status: "sending",
    };
    this.set({
      draft: "",
      fileError: null,
      files: [],
      outgoing: [...this.state.outgoing, message],
    });
    this.deliver(message);
  }

  resend(id: string): void {
    const message = this.state.outgoing.find((one) => one.id === id);
    if (message?.status === "failed") {
      this.setOutgoing(id, "sending");
      this.deliver(message);
    }
  }

  async saveEmail(address: string): Promise<void> {
    const email = address.trim();
    if (!email || this.state.emailStep === "saving") {
      return;
    }
    this.set({ email, emailStep: "saving" });
    try {
      const { confirmationRequired } = await this.api.setEmail(email);
      this.set({ emailStep: confirmationRequired ? "confirming" : "saved" });
    } catch {
      this.set({ emailStep: "failed" });
    }
  }

  changeEmail(): void {
    this.set({ emailStep: "asking" });
  }

  async refresh(delivered?: string): Promise<void> {
    this.messagesRequest += 1;
    const request = this.messagesRequest;
    const known = new Set(this.state.messages.map(({ id }) => id));
    const wasReady = this.state.messagesStatus === "ready";
    try {
      const messages = await this.api.getMessages();
      if (request === this.messagesRequest) {
        this.set({ messages, messagesStatus: "ready" });
        if (wasReady) {
          this.tellReplies(messages.filter(({ id }) => !known.has(id)));
        }
      }
    } catch {
      if (!wasReady) {
        this.set({ messagesStatus: "failed" });
      }
    }
    if (delivered) {
      this.set({
        outgoing: this.state.outgoing.filter(({ id }) => id !== delivered),
      });
    }
    await this.markRead();
  }

  private set(changes: Partial<ChatState>): void {
    this.state = { ...this.state, ...changes };
    this.onChange();
  }

  private setOutgoing(id: string, status: Outgoing["status"]): void {
    this.set({
      outgoing: this.state.outgoing.map((one) =>
        one.id === id ? { ...one, status } : one
      ),
    });
  }

  private deliver(message: Outgoing): void {
    this.deliveries = this.deliveries.then(async () => {
      try {
        const uploads = await Promise.all(message.files.map(this.api.upload));
        await this.api.sendMessage(message.body, uploads);
      } catch {
        this.setOutgoing(message.id, "failed");
        return;
      }
      this.set({
        emailStep:
          this.state.emailStep === "unasked" ? "asking" : this.state.emailStep,
        hasConversation: true,
      });
      await this.refresh(message.id);
      this.keepUp();
    });
  }

  private tellReplies(messages: Message[]): void {
    const reply = messages.findLast(({ isOwnMessage }) => !isOwnMessage);
    if (reply && this.state.isOpen) {
      this.onReply(reply);
    }
  }

  private async loadTeam(): Promise<void> {
    this.isTeamLoaded = true;
    try {
      this.set({ team: await this.api.getTeam() });
    } catch {
      // The chat works without knowing who answers.
      this.isTeamLoaded = false;
    }
  }

  /** Says once that the newest reply was seen, and only when it was. */
  private async markRead(): Promise<void> {
    const { isOpen, messages, unreadCount } = this.state;
    const newest = messages.findLast(({ isOwnMessage }) => !isOwnMessage)?.id;
    if (!(isOpen && newest) || document.hidden || newest === this.readId) {
      return;
    }
    this.readId = newest;
    await this.api.markRead().catch(() => {
      this.readId = undefined;
    });
    if (unreadCount > 0) {
      this.set({ unreadCount: 0 });
    }
  }

  /** Nobody waits for a reply to a conversation that never started. */
  private keepUp(): void {
    if (this.state.hasConversation) {
      this.polling.start(this.state.isOpen ? OPEN_POLL_MS : CLOSED_POLL_MS);
    }
  }

  private async poll(): Promise<void> {
    if (this.state.isOpen) {
      await this.refresh();
      return;
    }
    const unreadCount = await this.api
      .getUnreadCount()
      .catch(() => this.state.unreadCount);
    if (unreadCount !== this.state.unreadCount) {
      this.set({ unreadCount });
    }
  }
}
