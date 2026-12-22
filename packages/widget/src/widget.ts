import {
  fetchConversation,
  fetchMessages,
  fetchUnreadCount,
  fetchWidgetConfig,
  markMessagesAsRead,
  sendMessage,
  setEmail,
} from "./api";
import {
  announceReply,
  captureFocus,
  createAnnouncer,
  fitToContent,
  restoreFocus,
} from "./focus";
import { getWidgetStyles } from "./styles";
import type { WidgetState } from "./types";
import { renderWidgetHTML } from "./widget-html";
import { generateVisitorId } from "./widget-utils";

const STORAGE_KEY_VISITOR = "reflet_visitor_id";
const POLL_INTERVAL = 5000;

const readOrCreateVisitorId = (): string => {
  const stored = localStorage.getItem(STORAGE_KEY_VISITOR);
  if (stored) {
    return stored;
  }
  const visitorId = generateVisitorId();
  localStorage.setItem(STORAGE_KEY_VISITOR, visitorId);
  return visitorId;
};

export class RefletWidget {
  private readonly widgetId: string;
  private container: HTMLDivElement | null = null;
  private shadowRoot: ShadowRoot | null = null;
  private pollTimer: number | null = null;
  private returnFocusTo: HTMLElement | null = null;
  private announcer: HTMLElement | null = null;
  private readonly state: WidgetState = {
    config: null,
    draft: "",
    emailDraft: "",
    emailPrompt: "awaitingFirstMessage",
    hasConversation: false,
    isLoading: true,
    isOpen: false,
    messages: [],
    sendFailed: false,
    unreadCount: 0,
    visitorId: "",
  };

  constructor(widgetId: string) {
    this.widgetId = widgetId;
  }

  private get visitor() {
    return { visitorId: this.state.visitorId, widgetId: this.widgetId };
  }

  async init(): Promise<void> {
    const config = await fetchWidgetConfig(this.widgetId).catch(
      (error: unknown) => {
        console.error("[Reflet Widget] Could not load the widget", error);
        return null;
      }
    );
    if (!config) {
      return;
    }

    this.state.config = config;
    this.state.visitorId = readOrCreateVisitorId();

    this.createContainer();
    this.injectStyles();
    this.render();

    const conversation = await fetchConversation(this.visitor).catch(
      () => null
    );
    if (conversation) {
      this.state.hasConversation = true;
      this.state.emailPrompt = conversation.guestEmail ? "emailOnFile" : "form";
    }

    // Opened by the visitor or the host page while the conversation loaded.
    if (this.state.isOpen) {
      await this.loadOpenConversation();
    } else if (config.autoOpen) {
      await this.show(false);
    } else if (conversation) {
      await this.refreshUnreadCount();
      this.startPolling();
    }
  }

  private createContainer(): void {
    this.container = document.createElement("div");
    this.container.id = "reflet-widget-root";
    this.shadowRoot = this.container.attachShadow({ mode: "closed" });
    this.announcer = createAnnouncer(this.shadowRoot);
    document.body.appendChild(this.container);
  }

  private injectStyles(): void {
    if (!(this.shadowRoot && this.state.config)) {
      return;
    }

    const style = document.createElement("style");
    style.textContent = getWidgetStyles(
      this.state.config.primaryColor,
      this.state.config.zIndex
    );
    this.shadowRoot.appendChild(style);
  }

  private render(): void {
    if (!(this.shadowRoot && this.state.config)) {
      return;
    }

    // The markup is rebuilt on every change: keep the caret and scroll put.
    const focus = captureFocus(this.shadowRoot);
    const scrollTop =
      this.shadowRoot.querySelector(".reflet-messages")?.scrollTop;
    this.shadowRoot.querySelector(".reflet-widget-container")?.remove();

    const wrapper = document.createElement("div");
    wrapper.className = "reflet-widget-container";
    wrapper.innerHTML = renderWidgetHTML(this.state.config, this.state);
    this.shadowRoot.appendChild(wrapper);
    this.attachEventListeners();

    const messages = this.shadowRoot.querySelector(".reflet-messages");
    if (messages && scrollTop !== undefined) {
      messages.scrollTop = scrollTop;
    }
    if (focus) {
      restoreFocus(this.shadowRoot, focus);
    }
  }

  private attachEventListeners(): void {
    if (!this.shadowRoot) {
      return;
    }

    this.shadowRoot
      .querySelector(".reflet-launcher")
      ?.addEventListener("click", () => this.open());
    this.shadowRoot
      .querySelector(".reflet-close-btn")
      ?.addEventListener("click", () => this.close());
    this.shadowRoot
      .querySelector(".reflet-window")
      ?.addEventListener("keydown", (event) => {
        if (event instanceof KeyboardEvent && event.key === "Escape") {
          event.stopPropagation();
          this.close();
        }
      });

    const emailForm = this.shadowRoot.querySelector(".reflet-email-form");
    const emailInput = this.shadowRoot.querySelector(".reflet-email-input");
    if (emailForm && emailInput instanceof HTMLInputElement) {
      emailInput.addEventListener("input", () => {
        this.state.emailDraft = emailInput.value;
      });
      emailForm.addEventListener("submit", (event) => {
        event.preventDefault();
        this.handleEmailSubmit(emailInput.value.trim());
      });
    }

    const sendBtn = this.shadowRoot.querySelector(".reflet-send-btn");
    const input = this.shadowRoot.querySelector(".reflet-input");
    if (!(sendBtn && input instanceof HTMLTextAreaElement)) {
      return;
    }

    sendBtn.addEventListener("click", () => this.handleSend(input));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        this.handleSend(input);
      }
    });
    input.addEventListener("input", () => {
      this.state.draft = input.value;
      fitToContent(input);
    });
    fitToContent(input);
  }

  /** Opens the chat window and moves focus into it. Safe to call from the host page. */
  open(): Promise<void> {
    if (this.state.isOpen) {
      this.focusWindow();
      return Promise.resolve();
    }
    return this.show(true);
  }

  /** Closes the chat window and puts focus back where it was before opening. */
  close(): void {
    if (!this.state.isOpen) {
      return;
    }
    const focusWasInside = Boolean(this.shadowRoot?.activeElement);
    this.state.isOpen = false;
    this.render();
    if (focusWasInside) {
      const launcher = this.shadowRoot?.querySelector(".reflet-launcher");
      const target =
        launcher instanceof HTMLElement ? launcher : this.returnFocusTo;
      target?.focus();
    }
    this.returnFocusTo = null;
  }

  private async show(moveFocus: boolean): Promise<void> {
    if (moveFocus) {
      const active = document.activeElement;
      this.returnFocusTo = active instanceof HTMLElement ? active : null;
    }
    this.state.isOpen = true;
    this.render();
    if (moveFocus) {
      this.focusWindow();
    }
    await this.loadOpenConversation();
  }

  /** Touch devices get the window focused, not the textarea, so the keyboard stays down. */
  private focusWindow(): void {
    const target = window.matchMedia("(pointer: coarse)").matches
      ? this.shadowRoot?.querySelector(".reflet-window")
      : this.shadowRoot?.querySelector(".reflet-input");
    if (target instanceof HTMLElement) {
      target.focus();
    }
  }

  private async loadOpenConversation(): Promise<void> {
    if (!this.state.hasConversation) {
      this.state.isLoading = false;
      this.render();
      return;
    }
    this.state.isLoading = this.state.messages.length === 0;
    this.render();
    await this.loadMessages();
    this.state.isLoading = false;
    this.render();
    this.scrollToBottom();
    this.startPolling();
    await this.markRead();
  }

  private async handleSend(input: HTMLTextAreaElement): Promise<void> {
    const body = input.value.trim();
    if (!body) {
      return;
    }

    const tempMessageId = `temp_${Date.now()}`;
    this.state.draft = "";
    this.state.sendFailed = false;
    this.state.messages.push({
      attachments: [],
      body,
      createdAt: Date.now(),
      id: tempMessageId,
      isOwnMessage: true,
      senderType: "user",
    });
    this.render();
    this.scrollToBottom();

    try {
      await sendMessage(this.visitor, body, {
        referrer: document.referrer || undefined,
        url: window.location.href,
        userAgent: navigator.userAgent,
      });
    } catch {
      this.state.messages = this.state.messages.filter(
        (message) => message.id !== tempMessageId
      );
      this.state.draft = body;
      this.state.sendFailed = true;
      this.render();
      return;
    }

    this.state.hasConversation = true;
    if (this.state.emailPrompt === "awaitingFirstMessage") {
      this.state.emailPrompt = "form";
    }
    this.startPolling();
    await this.loadMessages();
    this.render();
    this.scrollToBottom();
  }

  private async handleEmailSubmit(email: string): Promise<void> {
    if (!email) {
      return;
    }
    this.state.emailDraft = email;
    this.state.emailPrompt = "saving";
    this.render();

    try {
      const { confirmationRequired } = await setEmail(this.visitor, email);
      this.state.emailPrompt = confirmationRequired
        ? "confirmationSent"
        : "subscribed";
    } catch {
      this.state.emailPrompt = "failed";
    }
    this.render();
    this.scrollToBottom();
  }

  private async loadMessages(): Promise<void> {
    this.state.messages = await fetchMessages(this.visitor).catch(
      () => this.state.messages
    );
  }

  private async markRead(): Promise<void> {
    await markMessagesAsRead(this.visitor).catch(() => false);
    this.state.unreadCount = 0;
  }

  private async refreshUnreadCount(): Promise<void> {
    const unreadCount = await fetchUnreadCount(this.visitor).catch(
      () => this.state.unreadCount
    );
    if (unreadCount !== this.state.unreadCount) {
      this.state.unreadCount = unreadCount;
      this.render();
    }
  }

  private scrollToBottom(): void {
    const messagesContainer =
      this.shadowRoot?.querySelector(".reflet-messages");
    if (messagesContainer) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
  }

  private startPolling(): void {
    this.stopPolling();
    this.pollTimer = window.setInterval(() => {
      this.poll();
    }, POLL_INTERVAL);
  }

  private stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private async poll(): Promise<void> {
    if (!this.state.isOpen) {
      await this.refreshUnreadCount();
      return;
    }

    const previousCount = this.state.messages.length;
    await this.loadMessages();
    if (this.state.messages.length > previousCount) {
      this.render();
      this.scrollToBottom();
      announceReply(
        this.announcer,
        this.state.messages.slice(previousCount),
        this.state.config?.organizationName ?? "Support"
      );
      await this.markRead();
    }
  }

  destroy(): void {
    this.stopPolling();
    this.container?.remove();
    this.container = null;
    this.shadowRoot = null;
    this.announcer = null;
  }
}
