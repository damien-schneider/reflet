import { boardUrl } from "@reflet/widget-core/api/workspace";
import type { Markup } from "@reflet/widget-core/dom/markup";
import { html } from "@reflet/widget-core/dom/markup";
import {
  closeButton,
  message,
  retryButton,
  workspaceLogo,
} from "@reflet/widget-core/dom/parts";
import { poweredBy } from "@reflet/widget-core/icons/brand";
import { isUnread } from "@reflet/widget-core/release/read-state";
import {
  releaseBones,
  renderRelease,
} from "@reflet/widget-core/release/release";
import type { ChangelogState } from "../state";

const renderReleases = (state: ChangelogState, isButton: boolean): Markup => {
  const { lastSeen, releases, workspace } = state;
  if (releases.status === "loading") {
    return releaseBones;
  }
  if (releases.status === "failed") {
    return message({
      action: retryButton("retry"),
      role: "alert",
      title: releases.reason,
    });
  }
  if (releases.data.length === 0) {
    return message({
      detail: "What the team ships shows up here.",
      title: "No release notes yet",
    });
  }
  const notesUrl = boardUrl(workspace, "/changelog");
  return html`${releases.data.map((release) =>
    renderRelease(release, {
      isButton,
      isNew: isUnread(release, lastSeen),
      notesUrl,
    })
  )}`;
};

interface PanelOptions {
  /** The page handles a click on a release. */
  isButton: boolean;
  /** Where the panel is: a corner of the page, its middle, or next to an element. */
  place: "center" | "left" | "right";
}

export const renderPanel = (
  state: ChangelogState,
  { isButton, place }: PanelOptions
): Markup => {
  const { isBrandingShown, workspace } = state;
  return html`${place === "center" && html`<div class="scrim"></div>`}<section class="panel floating ${place}" role="dialog" aria-modal="true" aria-labelledby="title"><header class="head">${workspace && workspaceLogo(workspace)}<h2 class="head-title" id="title" tabindex="-1">What’s new</h2>${closeButton()}</header><div class="scroll">${renderReleases(state, isButton)}</div>${poweredBy(!isBrandingShown)}</section>`;
};
