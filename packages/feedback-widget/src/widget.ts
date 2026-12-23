import { createRequest } from "@reflet/widget-core/api/client";
import { unsignedUserToken } from "@reflet/widget-core/api/user-token";
import type { WidgetConfig as WorkspaceConfig } from "@reflet/widget-core/api/widget-config";
import { loadWidgetConfig } from "@reflet/widget-core/api/widget-config";
import type { WidgetHost } from "@reflet/widget-core/dom/host";
import { createHost } from "@reflet/widget-core/dom/host";
import { html } from "@reflet/widget-core/dom/markup";
import { ModalFocus } from "@reflet/widget-core/dom/modal-focus";
import { patch } from "@reflet/widget-core/dom/patch";
import { fitToText } from "@reflet/widget-core/text/field-height";
import { FeedbackApi } from "./api/feedback-api";
import { Board } from "./board/board";
import type { Tab } from "./board/state";
import type { WidgetConfig } from "./config";
import { resolveOptions } from "./config";
import { listen } from "./events";
import { SurveyLoader } from "./survey-loader";
import { renderLauncher, renderPanel } from "./views/frame";
import { BOARD_CSS } from "./views/styles";

declare const __API_URL__: string;

const HOST_ID = "reflet-feedback-widget-root";

/** The feedback widget of a page: its button, its panel and its surveys. */
export class RefletFeedbackWidget {
  private readonly board: Board;
  private readonly config: WidgetConfig;
  private readonly surveys: SurveyLoader;
  private focus: ModalFocus | null = null;
  private host: WidgetHost | null = null;
  /** What was last drawn, to know when the visitor is somewhere new. */
  private shown = "";
  /** Private boards and refused keys have surveys at most, never a panel. */
  private isAvailable = false;
  /** Somebody sent an idea, and a survey may follow. */
  private isSurveyDue = false;

  constructor(config: WidgetConfig) {
    this.config = config;
    const request = createRequest({
      baseUrl: __API_URL__,
      publicKey: config.publicKey,
      userToken:
        config.userToken ?? (config.user && unsignedUserToken(config.user)),
    });
    this.surveys = new SurveyLoader({
      callbacks: config.survey,
      isBrandingHidden: () => this.board.store.state.isBrandingHidden,
      request,
    });
    this.board = new Board({
      api: new FeedbackApi(request),
      config,
      onChange: () => this.render(),
      onSent: () => {
        this.isSurveyDue = true;
        this.askAfterSending();
      },
      options: resolveOptions(config),
    });
    this.loadConfig = () => loadWidgetConfig(request);
  }

  private readonly loadConfig: () => ReturnType<typeof loadWidgetConfig>;

  async init(): Promise<void> {
    this.host = this.createHost();
    this.applyTheme();
    this.surveys.attach(this.host.root);
    const loading = this.loadConfig();
    if (this.config.features?.surveys !== false) {
      this.surveys.start(loading);
    }
    const answer = await loading;
    if (!this.host) {
      return;
    }
    if (answer.status === "refused") {
      console.error(
        `[Reflet] The feedback widget is off: ${answer.reason}. Check the public key and the allowed sites in your workspace settings.`
      );
      return;
    }
    this.start(answer.config);
  }

  /** Opens the panel, on a tab when one is named. */
  open(tab?: Tab): void {
    this.board.open(tab);
    this.config.onOpen?.();
  }

  close(): void {
    this.board.close();
    this.config.onClose?.();
    this.askAfterSending();
  }

  destroy(): void {
    this.surveys.destroy();
    this.board.destroy();
    this.focus?.release();
    this.focus = null;
    this.host?.remove();
    this.host = null;
  }

  /** Records a custom event; surveys triggered by it show when eligible. */
  track(eventName: string): void {
    this.surveys.track(eventName);
  }

  /** Shows a survey by id (including manual ones). Resolves false when it can't be shown now. */
  showSurvey(surveyId: string): Promise<boolean> {
    return this.surveys.show(surveyId);
  }

  dismissSurvey(): void {
    this.surveys.dismiss();
  }

  private get isInline(): boolean {
    return this.config.mode === "inline";
  }

  private createHost(): WidgetHost {
    const { targetId } = this.config;
    const host = createHost({
      css: BOARD_CSS,
      id: HOST_ID,
      kind: "feedback",
      target:
        this.isInline && targetId ? document.getElementById(targetId) : null,
    });
    if (!this.isInline) {
      this.focus = new ModalFocus(host.root, host.element, (by) =>
        by === "escape" ? this.leave() : this.close()
      );
    }
    listen({
      board: this.board,
      onAction: (action) => this.run(action),
      view: host.view,
    });
    return host;
  }

  private applyTheme(workspaceColor?: string | null): void {
    this.host?.setTheme({
      color: this.config.primaryColor ?? workspaceColor,
      theme: this.config.theme ?? "light",
    });
  }

  private start({
    hideBranding,
    isPublic,
    needsApproval,
    primaryColor,
    widget,
    workspace,
  }: WorkspaceConfig): void {
    this.applyTheme(primaryColor);
    this.isAvailable = isPublic;
    this.board.store.options = resolveOptions(this.config, widget);
    this.board.store.set({
      isBrandingHidden: hideBranding,
      needsApproval,
      workspace,
    });
    if (isPublic && this.isInline) {
      this.board.open();
    }
  }

  /** Escape leaves the search before it leaves the panel. */
  private leave(): void {
    const { list, view } = this.board.store.state;
    if (view === "list" && list.isSearchOpen) {
      this.board.ideas.toggleSearch();
    } else {
      this.close();
    }
  }

  /** A survey waits until the panel is closed, so it never covers the confirmation. */
  private askAfterSending(): void {
    if (this.isSurveyDue && (this.isInline || !this.board.store.state.isOpen)) {
      this.isSurveyDue = false;
      this.surveys.notifyFeedbackSubmitted();
    }
  }

  private run(action: string): void {
    if (action === "open") {
      this.open();
    } else if (action === "close") {
      this.close();
    } else if (action === "sign-in" && this.config.loginUrl) {
      window.location.assign(
        this.config.loginUrl.replace(
          "{url}",
          encodeURIComponent(window.location.href)
        )
      );
    }
  }

  private render(): void {
    if (!(this.host && this.isAvailable)) {
      return;
    }
    const { options, state } = this.board.store;
    patch(
      this.host.view,
      state.isOpen
        ? renderPanel({ config: this.config, options, state })
        : html`${!this.isInline && renderLauncher(options)}`
    );
    fitToText(this.host.view);
    this.moveFocus();
  }

  /** The keyboard follows the visitor to each new screen, and back to the button at the end. */
  private moveFocus(): void {
    const { isOpen, list, open, view } = this.board.store.state;
    const shown = isOpen
      ? `${view}:${view === "detail" ? open?.id : list.isSearchOpen}`
      : "";
    if (shown === this.shown || !this.host) {
      return;
    }
    const { shown: before } = this;
    this.shown = shown;
    const { view: root } = this.host;
    if (!isOpen) {
      this.focus?.release(root.querySelector<HTMLElement>(".launcher"));
      return;
    }
    const first = this.findFocus(before);
    const panel = root.querySelector<HTMLElement>(".panel");
    if (this.focus && panel) {
      this.focus.attach(panel, first);
    }
    if (before) {
      first?.focus();
    }
  }

  /** The field to write in, the control just used, the idea just left, or the heading. */
  private findFocus(before: string): HTMLElement | null {
    const { open, view } = this.board.store.state;
    const active = this.host?.root.activeElement;
    const candidates = [
      "[data-autofocus]",
      active?.matches(".tab") && `.tab[aria-current="page"]`,
      before === "list:true" && '[data-action="search"]',
      view === "list" && open && `.idea-open[data-id="${CSS.escape(open.id)}"]`,
      "#title",
    ];
    for (const selector of candidates) {
      const found =
        selector && this.host?.view.querySelector<HTMLElement>(selector);
      if (found) {
        return found;
      }
    }
    return null;
  }
}
