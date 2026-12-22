import { boardUrl } from "@reflet/widget-core/api/workspace";
import type { Markup } from "@reflet/widget-core/dom/markup";
import { html, trusted } from "@reflet/widget-core/dom/markup";
import { message } from "@reflet/widget-core/dom/parts";
import { stageMark } from "@reflet/widget-core/icons/stage";
import { isUnread } from "@reflet/widget-core/release/read-state";
import {
  releaseBones,
  renderRelease,
} from "@reflet/widget-core/release/release";
import { votesText } from "@reflet/widget-core/text/time";
import type { RoadmapLane } from "../api/types";
import type { BoardState } from "../board/state";
import { renderRemote } from "./panel-view";

/** A glimpse: the rest is on the board. */
const LANE_SIZE = 5;
/** Ideas nobody has decided on are in the list, not on the roadmap. */
const OFF_ROADMAP = new Set(["closed", "open", "under_review"]);

const ROADMAP_BONES: Markup = trusted(
  `<div role="status" aria-label="Loading the roadmap" class="lanes">${'<div class="lane"><div class="bone" style="width:110px;height:16px"></div><div class="bone" style="width:80%;height:16px;margin-top:16px"></div><div class="bone" style="width:62%;height:16px;margin-top:16px"></div></div>'.repeat(2)}</div>`
);

const renderLane = (lane: RoadmapLane): Markup =>
  html`<section class="lane" data-key="${lane.id}"><h3 class="lane-title">${stageMark(lane.semanticStatus ?? "planned")}${lane.name}<span class="note">${lane.items.length}</span></h3><ul>${lane.items
    .slice(0, LANE_SIZE)
    .map(
      (item) =>
        html`<li><button class="lane-item" type="button" data-action="idea" data-id="${item.id}"><span class="cut">${item.title}</span><span class="note">${votesText(item.voteCount)}</span></button></li>`
    )}</ul></section>`;

const boardLink = (url: string | null, label: string): Markup | null =>
  url
    ? html`<a class="button quiet wide" href="${url}" target="_blank" rel="noopener">${label}</a>`
    : null;

export const renderRoadmap = (state: BoardState): Markup =>
  renderRemote(state.roadmap, ROADMAP_BONES, {
    ready: (lanes) => {
      const shown = lanes.filter(
        (lane) =>
          lane.items.length > 0 && !OFF_ROADMAP.has(lane.semanticStatus ?? "")
      );
      if (shown.length === 0) {
        return message({
          detail: "What the team plans and builds shows up here.",
          title: "Nothing on the roadmap yet",
        });
      }
      const hasMore = shown.some((lane) => lane.items.length > LANE_SIZE);
      return html`<div class="lanes">${shown.map(renderLane)}</div>${hasMore && boardLink(boardUrl(state.workspace, "/roadmap"), "View the full roadmap")}`;
    },
    retry: "retry-roadmap",
  });

export const renderReleases = (state: BoardState): Markup =>
  renderRemote(state.releases, releaseBones, {
    ready: (releases) => {
      if (releases.length === 0) {
        return message({
          detail: "What the team ships shows up here.",
          title: "No release notes yet",
        });
      }
      const notesUrl = boardUrl(state.workspace, "/changelog");
      return html`${releases.map((release) =>
        renderRelease(release, {
          isNew: isUnread(release, state.lastSeen),
          notesUrl,
        })
      )}`;
    },
    retry: "retry-changelog",
  });
