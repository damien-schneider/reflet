import { boardUrl } from "@reflet/widget-core/api/workspace";
import type { Markup } from "@reflet/widget-core/dom/markup";
import { html } from "@reflet/widget-core/dom/markup";
import { message, retryButton } from "@reflet/widget-core/dom/parts";
import type { BoardState, Remote } from "../board/state";
import type { WidgetConfig, WidgetOptions } from "../config";

export interface PanelView {
  config: WidgetConfig;
  options: WidgetOptions;
  state: BoardState;
}

/** Where to sign in: on the site itself, or on the board when the site has no page for it. */
export const signInLink = ({ config, state }: PanelView): Markup | null => {
  if (config.loginUrl) {
    return html`<button class="text-button" type="button" data-action="sign-in">Sign in</button>`;
  }
  const url = boardUrl(state.workspace);
  return url
    ? html`<a class="text-button" href="${url}" target="_blank" rel="noopener">Open the board</a>`
    : null;
};

/** The three states of anything we ask Reflet for. */
export const renderRemote = <T>(
  remote: Remote<T>,
  bones: Markup,
  parts: { ready: (data: T) => Markup; retry: string }
): Markup => {
  if (remote.status === "loading") {
    return bones;
  }
  return remote.status === "ready"
    ? parts.ready(remote.data)
    : message({
        action: retryButton(parts.retry),
        role: "alert",
        title: remote.reason,
      });
};
