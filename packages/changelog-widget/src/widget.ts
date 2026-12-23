import type { ApiRequest } from "@reflet/widget-core/api/client";
import {
  createRequest,
  explainLoadFailure,
  parseResponse,
} from "@reflet/widget-core/api/client";
import type { WidgetConfig } from "@reflet/widget-core/api/widget-config";
import { loadWidgetConfig } from "@reflet/widget-core/api/widget-config";
import type { WidgetHost } from "@reflet/widget-core/dom/host";
import { createHost } from "@reflet/widget-core/dom/host";
import type { Markup } from "@reflet/widget-core/dom/markup";
import { html } from "@reflet/widget-core/dom/markup";
import { ModalFocus } from "@reflet/widget-core/dom/modal-focus";
import { patch } from "@reflet/widget-core/dom/patch";
import {
  countUnread,
  markSeen,
  readLastSeen,
} from "@reflet/widget-core/release/read-state";
import { isReleaseList } from "@reflet/widget-core/release/release";
import type { ChangelogState } from "./state";
import { STARTING_STATE } from "./state";
import { placeNextTo, Triggers } from "./triggers";
import type { ChangelogWidgetConfig } from "./types";
import { renderCard } from "./views/card";
import { renderPanel } from "./views/panel";
import { CHANGELOG_CSS } from "./views/styles";

declare const __API_URL__: string;

const HOST_ID = "reflet-changelog-widget-root";
const DEFAULT_MAX_ENTRIES = 10;

/** Release notes on somebody's own site. */
export class RefletChangelogWidget {
  private readonly config: ChangelogWidgetConfig;
  private readonly request: ApiRequest;
  private focus: ModalFocus | null = null;
  private host: WidgetHost | null = null;
  private position: "bottom-left" | "bottom-right" = "bottom-right";
  private state: ChangelogState = STARTING_STATE;
  /** What the panel opened from, in `trigger` mode. */
  private trigger: Element | null = null;
  private triggers: Triggers | null = null;

  constructor(config: ChangelogWidgetConfig) {
    this.config = config;
    this.request = createRequest({
      baseUrl: __API_URL__,
      publicKey: config.publicKey,
    });
  }

  async init(): Promise<void> {
    this.host = createHost({
      css: CHANGELOG_CSS,
      id: HOST_ID,
      kind: "changelog",
    });
    this.focus = new ModalFocus(this.host.root, this.host.element, () =>
      this.close()
    );
    this.host.view.addEventListener("click", this.onClick);
    window.addEventListener("resize", this.place);
    this.applyTheme();
    const [answer] = await Promise.all([
      loadWidgetConfig(this.request),
      this.loadReleases(),
    ]);
    if (!this.host) {
      return;
    }
    if (answer.status === "refused") {
      console.error(
        `[Reflet] The changelog widget is off: ${answer.reason}. Check the public key and the allowed sites in your workspace settings.`
      );
      this.destroy();
      return;
    }
    this.start(answer.config);
  }

  open(): void {
    if (!this.host || this.state.isOpen) {
      return;
    }
    this.set({
      isOpen: true,
      lastSeen: readLastSeen(this.config.publicKey),
    });
    this.read();
    this.config.onOpen?.();
  }

  close(): void {
    if (!this.state.isOpen) {
      return;
    }
    this.set({ isOpen: false });
    this.focus?.release();
    this.trigger = null;
    this.config.onClose?.();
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
    this.read();
  }

  destroy(): void {
    this.triggers?.destroy();
    this.triggers = null;
    window.removeEventListener("resize", this.place);
    this.focus?.release();
    this.focus = null;
    this.host?.remove();
    this.host = null;
  }

  private start({
    hideBranding,
    isPublic,
    primaryColor,
    widget,
    workspace,
  }: WidgetConfig): void {
    // A private board has no public notes: an element of the page keeps its own link.
    if (!isPublic) {
      this.destroy();
      return;
    }
    this.applyTheme(primaryColor);
    this.position = this.config.position ?? widget.position;
    if (this.config.mode === "trigger") {
      this.triggers = new Triggers(
        this.config.triggerSelector ?? "[data-reflet-changelog]",
        (trigger) => {
          this.trigger = trigger;
          this.toggle();
        }
      );
    }
    this.set({ isBrandingShown: !hideBranding, isStarted: true, workspace });
    if (
      this.config.autoOpenForNew &&
      this.config.mode !== "trigger" &&
      this.state.unreadCount > 0
    ) {
      this.open();
    }
  }

  private applyTheme(workspaceColor?: string | null): void {
    this.host?.setTheme({
      color: this.config.primaryColor ?? workspaceColor,
      theme: this.config.theme ?? "light",
    });
  }

  private async loadReleases(): Promise<void> {
    const limit = this.config.maxEntries ?? DEFAULT_MAX_ENTRIES;
    this.set({ releases: { status: "loading" } });
    try {
      const data = parseResponse(
        await this.request(`/api/v1/feedback/changelog?limit=${limit}`),
        isReleaseList
      );
      this.set({
        releases: { data, status: "ready" },
        unreadCount: countUnread(data, readLastSeen(this.config.publicKey)),
      });
      if (this.state.isOpen) {
        this.read();
      }
    } catch {
      const reason = explainLoadFailure("The release notes didn’t load.");
      this.set({ releases: { reason, status: "failed" } });
    }
  }

  private read(): void {
    const { releases } = this.state;
    if (releases.status === "ready") {
      markSeen(this.config.publicKey, releases.data);
      this.set({ unreadCount: 0 });
    }
  }

  private readonly onClick = ({ target }: Event): void => {
    const control =
      target instanceof Element
        ? target.closest<HTMLElement>("[data-action]")
        : null;
    switch (control?.dataset.action) {
      case "close":
        this.close();
        break;
      case "dismiss":
        this.markAsRead();
        break;
      case "open":
        this.open();
        break;
      case "release":
        this.pick(control.dataset.id);
        break;
      case "retry":
        this.loadReleases();
        break;
      default:
        // The page around a panel in the middle belongs to our own scrim.
        if (target instanceof Element && target.matches(".scrim")) {
          this.close();
        }
    }
  };

  private pick(id: string | undefined): void {
    const { releases } = this.state;
    const release =
      releases.status === "ready" &&
      releases.data.find((entry) => entry.id === id);
    if (release) {
      this.config.onEntryClick?.(release);
    }
  }

  private set(changes: Partial<ChangelogState>): void {
    this.state = { ...this.state, ...changes };
    this.triggers?.showCount(this.state.unreadCount);
    this.render();
  }

  private render(): void {
    if (!this.host) {
      return;
    }
    const { view } = this.host;
    const { isOpen } = this.state;
    const wasOpen = view.querySelector(".panel") !== null;
    const side = this.position === "bottom-left" ? "left" : "right";
    patch(
      view,
      isOpen
        ? renderPanel(this.state, {
            isButton: this.config.onEntryClick !== undefined,
            place: this.config.mode === "popup" ? "center" : side,
          })
        : html`${this.renderCard(side)}`
    );
    const panel = view.querySelector<HTMLElement>(".panel");
    this.place();
    if (panel && !wasOpen) {
      this.focus?.attach(panel, panel.querySelector<HTMLElement>("#title"));
    }
  }

  private renderCard(side: "left" | "right"): Markup | null {
    const { isStarted, releases, unreadCount } = this.state;
    const newest = releases.status === "ready" ? releases.data[0] : undefined;
    const isCard = (this.config.mode ?? "card") === "card";
    return isStarted && isCard && newest && unreadCount > 0
      ? renderCard(newest, { side, unreadCount })
      : null;
  }

  private readonly place = (): void => {
    const panel = this.host?.view.querySelector<HTMLElement>(".panel");
    if (panel && this.trigger) {
      placeNextTo(panel, this.trigger);
    }
  };
}
