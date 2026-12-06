import { ChangelogApi } from "./api";
import { DEFAULT_PRIMARY_COLOR } from "./color-utils";
import {
  countUnread,
  latestTimestamp,
  readLastSeen,
  writeLastSeen,
} from "./read-state";
import { getChangelogStyles } from "./styles";
import type {
  ChangelogEntry,
  ChangelogWidgetConfig,
  ChangelogWidgetState,
} from "./types";
import { renderCardModeHTML, renderPanelHTML } from "./widget-html";

const DEFAULT_MAX_ENTRIES = 10;

export class RefletChangelogWidget {
  private readonly config: ChangelogWidgetConfig;
  private readonly api: ChangelogApi;
  private container: HTMLDivElement | null = null;
  private shadowRoot: ShadowRoot | null = null;
  private triggerElements: Element[] = [];
  private readonly boundTriggerHandler: (e: Event) => void;
  private readonly boundEscapeHandler: (e: KeyboardEvent) => void;
  private previousFocus: HTMLElement | null = null;
  /** Read position before the panel opened, so "New" marks survive opening it. */
  private lastSeenAtOpen = 0;
  private readonly state: ChangelogWidgetState = {
    entries: [],
    error: null,
    isLoading: true,
    isOpen: false,
    showBranding: false,
    unreadCount: 0,
  };

  constructor(config: ChangelogWidgetConfig) {
    this.config = {
      ...config,
      autoOpenForNew: config.autoOpenForNew ?? false,
      maxEntries: config.maxEntries ?? DEFAULT_MAX_ENTRIES,
      mode: config.mode ?? "card",
      position: config.position ?? "bottom-right",
      primaryColor: config.primaryColor ?? DEFAULT_PRIMARY_COLOR,
      theme: config.theme ?? "light",
      triggerSelector: config.triggerSelector ?? "[data-reflet-changelog]",
    };

    this.api = new ChangelogApi(config.publicKey);
    this.boundTriggerHandler = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      this.toggle();
    };
    this.boundEscapeHandler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && this.state.isOpen) {
        e.preventDefault();
        this.close();
      }
    };
  }

  async init(): Promise<void> {
    this.createContainer();
    this.injectStyles();

    if (this.config.mode === "trigger") {
      this.bindTriggers();
    }

    this.render();

    await Promise.all([this.loadBranding(), this.loadEntries()]);
  }

  private async loadBranding(): Promise<void> {
    try {
      this.state.showBranding = !(await this.api.getHideBranding());
    } catch {
      this.state.showBranding = true;
    }
    if (this.state.isOpen) {
      this.render();
    }
  }

  private async loadEntries(): Promise<void> {
    try {
      const entries = await this.api.getChangelog(this.config.maxEntries);
      this.state.entries = entries;
      this.state.isLoading = false;
      this.state.unreadCount = this.computeUnreadCount(entries);
      this.updateTriggerBadges();

      if (
        this.config.autoOpenForNew &&
        this.state.unreadCount > 0 &&
        this.config.mode !== "trigger"
      ) {
        // open() marks the updates as read and binds Escape like a manual open.
        this.open();
        return;
      }

      this.render();
      this.updateTriggerBadges();
    } catch (error) {
      this.state.error =
        error instanceof Error ? error.message : "Failed to load changelog";
      this.state.isLoading = false;
      this.render();
    }
  }

  private createContainer(): void {
    this.container = document.createElement("div");
    this.container.id = "reflet-changelog-widget-root";
    this.shadowRoot = this.container.attachShadow({ mode: "closed" });
    document.body.appendChild(this.container);
  }

  private injectStyles(): void {
    if (!this.shadowRoot) {
      return;
    }

    const { primaryColor, theme } = this.config;
    let resolvedTheme: "light" | "dark" = theme === "dark" ? "dark" : "light";
    if (theme === "auto") {
      resolvedTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    }

    const style = document.createElement("style");
    style.textContent = getChangelogStyles(
      primaryColor ?? DEFAULT_PRIMARY_COLOR,
      resolvedTheme
    );
    this.shadowRoot.appendChild(style);
  }

  private bindTriggers(): void {
    const selector = this.config.triggerSelector ?? "[data-reflet-changelog]";
    const elements = document.querySelectorAll(selector);
    this.triggerElements = Array.from(elements);

    for (const el of this.triggerElements) {
      el.addEventListener("click", this.boundTriggerHandler);
    }
  }

  private unbindTriggers(): void {
    for (const el of this.triggerElements) {
      el.removeEventListener("click", this.boundTriggerHandler);
    }
    this.triggerElements = [];
  }

  private updateTriggerBadges(): void {
    const { unreadCount } = this.state;
    for (const el of this.triggerElements) {
      const badge = el.querySelector("[data-reflet-changelog-badge]");
      if (badge instanceof HTMLElement) {
        badge.textContent = unreadCount > 0 ? String(unreadCount) : "";
        badge.style.display = unreadCount > 0 ? "inline-flex" : "none";
      }
    }
  }

  private computeUnreadCount(entries: ChangelogEntry[]): number {
    return countUnread(entries, readLastSeen(this.config.publicKey));
  }

  private markAllAsRead(): void {
    const latest = latestTimestamp(this.state.entries);
    if (latest === 0) {
      return;
    }
    writeLastSeen(this.config.publicKey, latest);
    this.state.unreadCount = 0;
    this.updateTriggerBadges();
  }

  private render(): void {
    if (!this.shadowRoot) {
      return;
    }

    const existingContainer = this.shadowRoot.querySelector(
      ".reflet-changelog-container"
    );
    if (existingContainer) {
      existingContainer.remove();
    }

    const wrapper = document.createElement("div");
    wrapper.className = "reflet-changelog-container";
    wrapper.innerHTML = this.buildHTML();
    this.shadowRoot.appendChild(wrapper);
    this.attachEventListeners();
  }

  private buildHTML(): string {
    const { mode, position } = this.config;
    const { isOpen, isLoading, entries, unreadCount, error, showBranding } =
      this.state;

    if (isOpen) {
      return renderPanelHTML({
        entries,
        entriesClickable: this.config.onEntryClick !== undefined,
        error,
        isLoading,
        lastSeen: this.lastSeenAtOpen,
        panelType: mode === "trigger" ? "trigger" : "popup",
        showBranding,
      });
    }
    if (mode === "card" && !isLoading && !error) {
      return renderCardModeHTML(entries, unreadCount, position);
    }
    return "";
  }

  private attachEventListeners(): void {
    if (!this.shadowRoot) {
      return;
    }

    const overlay = this.shadowRoot.querySelector(".reflet-changelog-overlay");
    if (overlay) {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
          this.close();
        }
      });
    }

    const panel = this.shadowRoot.querySelector(".reflet-changelog-panel");
    if (panel) {
      panel.addEventListener("click", (e) => e.stopPropagation());
    }

    const card = this.shadowRoot.querySelector("[data-action='open-panel']");
    if (card) {
      card.addEventListener("click", () => this.open());
    }

    const actionButtons = Array.from(
      this.shadowRoot.querySelectorAll("[data-action]")
    );
    for (const btn of actionButtons) {
      const action = btn.getAttribute("data-action");
      if (action === "close") {
        btn.addEventListener("click", (e: Event) => {
          e.stopPropagation();
          this.close();
        });
      } else if (action === "dismiss") {
        btn.addEventListener("click", (e: Event) => {
          e.stopPropagation();
          this.dismiss();
        });
      } else if (action === "retry") {
        btn.addEventListener("click", (e: Event) => {
          e.stopPropagation();
          this.retry();
        });
      }
    }

    // Entry clicks
    const entryElements = Array.from(
      this.shadowRoot.querySelectorAll(".reflet-changelog-entry")
    );
    for (const el of entryElements) {
      el.addEventListener("click", () => {
        const entryId = el.getAttribute("data-entry-id");
        if (entryId && this.config.onEntryClick) {
          const entry = this.state.entries.find((e) => e.id === entryId);
          if (entry) {
            this.config.onEntryClick(entry);
          }
        }
      });
    }
  }

  private async retry(): Promise<void> {
    this.state.error = null;
    this.state.isLoading = true;
    this.render();

    try {
      const entries = await this.api.getChangelog(this.config.maxEntries);
      this.state.entries = entries;
      this.state.isLoading = false;
      this.state.unreadCount = this.computeUnreadCount(entries);
      this.render();
      this.updateTriggerBadges();
    } catch (error) {
      this.state.error =
        error instanceof Error ? error.message : "Failed to load changelog";
      this.state.isLoading = false;
      this.render();
    }
  }

  private dismiss(): void {
    this.markAllAsRead();
    this.render();
  }

  private focusPanel(): void {
    this.shadowRoot
      ?.querySelector<HTMLElement>(".reflet-changelog-close-btn")
      ?.focus();
  }

  open(): void {
    this.previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    this.state.isOpen = true;
    this.lastSeenAtOpen = readLastSeen(this.config.publicKey);
    this.markAllAsRead();
    this.config.onOpen?.();
    this.render();
    document.addEventListener("keydown", this.boundEscapeHandler, true);
    this.focusPanel();
  }

  close(): void {
    this.state.isOpen = false;
    this.config.onClose?.();
    this.render();
    document.removeEventListener("keydown", this.boundEscapeHandler, true);
    if (this.previousFocus?.isConnected) {
      this.previousFocus.focus();
    }
    this.previousFocus = null;
  }

  toggle(): void {
    if (this.state.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  getUnreadCount(): number {
    return this.state.unreadCount;
  }

  markAsRead(): void {
    this.markAllAsRead();
    this.render();
  }

  destroy(): void {
    this.unbindTriggers();
    document.removeEventListener("keydown", this.boundEscapeHandler, true);
    if (this.container) {
      this.container.remove();
      this.container = null;
      this.shadowRoot = null;
    }
  }
}
