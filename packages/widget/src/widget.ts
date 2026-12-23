import type { WidgetHost } from "@reflet/widget-core/dom/host";
import { createHost } from "@reflet/widget-core/dom/host";
import { patch } from "@reflet/widget-core/dom/patch";
import { fitToText } from "@reflet/widget-core/text/field-height";
import type { WidgetTheme } from "@reflet/widget-core/theme/theme-css";
import { ChatApi } from "./api/chat-api";
import type { ChatConfig, Message } from "./api/types";
import { Chat } from "./chat/chat";
import { listen } from "./events";
import { Follow } from "./follow";
import { renderLauncher, renderPanel } from "./views/panel";
import { CHAT_CSS } from "./views/styles";

const HOST_ID = "reflet-widget-root";
const createAnnouncer = (root: ShadowRoot): HTMLElement => {
  const announcer = document.createElement("p");
  announcer.className = "sr";
  announcer.setAttribute("role", "status");
  root.append(announcer);
  return announcer;
};

/** The support chat of a page: its button, its panel and one conversation. */
export class RefletWidget {
  private readonly api: ChatApi;
  private announcer: HTMLElement | null = null;
  private chat: Chat | null = null;
  private host: WidgetHost | null = null;
  private returnFocusTo: HTMLElement | null = null;
  private follow: Follow | null = null;
  private outgoingCount = 0;
  private readonly theme: WidgetTheme;

  constructor(
    widgetId: string,
    { theme = "light" }: { theme?: WidgetTheme } = {}
  ) {
    this.api = new ChatApi(widgetId);
    this.theme = theme;
  }

  async init(): Promise<void> {
    const config = await this.api.getConfig().catch((error: unknown) => {
      console.error("[Reflet] The chat could not load.", error);
      return null;
    });
    if (!config) {
      return;
    }
    this.mount(config);
    const resumed = this.chat?.resume();
    if (config.autoOpen) {
      this.chat?.open();
    }
    await resumed;
  }

  /** Opens the chat and moves the keyboard into it. Safe to call from the host page. */
  open(): void {
    if (!this.chat) {
      return;
    }
    if (!this.chat.state.isOpen) {
      const { activeElement } = document;
      this.returnFocusTo =
        activeElement instanceof HTMLElement ? activeElement : null;
      this.chat.open();
    }
    this.focusPanel();
  }

  /** Closes the chat and puts the keyboard back where it was. */
  close(): void {
    const isInside = Boolean(this.host?.root.activeElement);
    if (!this.chat?.state.isOpen) {
      return;
    }
    this.chat.close();
    if (isInside) {
      const launcher = this.find(".launcher");
      (launcher ?? this.returnFocusTo)?.focus();
    }
    this.returnFocusTo = null;
  }

  destroy(): void {
    this.chat?.destroy();
    this.host?.remove();
    this.chat = null;
    this.host = null;
    this.announcer = null;
  }

  private mount(config: ChatConfig): void {
    const host = createHost({
      css: `${CHAT_CSS}:host([data-floating]){z-index:${config.zIndex}!important}`,
      id: HOST_ID,
      kind: "chat",
    });
    host.setTheme({ color: config.primaryColor, theme: this.theme });
    this.host = host;
    this.announcer = createAnnouncer(host.root);
    this.chat = new Chat({
      api: this.api,
      config,
      onChange: () => this.render(),
      onReply: (message) => this.announce(message),
    });
    listen({
      chat: this.chat,
      onClose: () => this.close(),
      onOpen: () => this.open(),
      view: host.view,
    });
    // After the listeners above, which make the field grow and the messages move.
    this.follow = new Follow(host.view, () => this.find(".chat-scroll"));
    this.render();
  }

  private render(): void {
    if (!(this.host && this.chat)) {
      return;
    }
    const { state } = this.chat;
    const { config, isOpen } = state;
    if (isOpen) {
      patch(this.host.view, renderPanel(state));
      fitToText(this.host.view);
    } else {
      this.host.view.replaceChildren();
      if (config.showLauncher) {
        patch(this.host.view, renderLauncher(state));
      }
    }
    // What the visitor just sent is always shown.
    if (state.outgoing.length > this.outgoingCount || !isOpen) {
      this.follow?.restart();
    } else {
      this.follow?.update();
    }
    this.outgoingCount = state.outgoing.length;
  }

  private find(selector: string): HTMLElement | null {
    return this.host?.view.querySelector<HTMLElement>(selector) ?? null;
  }

  /** On a touch screen the panel gets the focus, not the field, so the keyboard stays down. */
  private focusPanel(): void {
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    this.find(isTouch ? ".panel" : "#message")?.focus();
  }

  private announce({ body, senderName }: Message): void {
    if (this.announcer) {
      const name = senderName ?? this.chat?.state.config.organizationName;
      this.announcer.textContent = `${name}: ${body || "sent a file"}`;
    }
  }
}
