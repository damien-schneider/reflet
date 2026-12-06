import { chipColor } from "./color-utils";
import type { ChangelogEntry, Remote, RoadmapLane } from "./types";
import { escapeHtml, formatDate } from "./widget-utils";

function renderRemoteHTML<T>(
  remote: Remote<T> | null,
  copy: { failed: string; retryAction: string },
  renderData: (data: T) => string
): string {
  if (!remote || remote.status === "loading") {
    return `
      <div class="reflet-loading" role="status" aria-label="Loading">
        <div class="reflet-spinner"></div>
      </div>
    `;
  }
  if (remote.status === "failed") {
    return `
      <div class="reflet-error" role="alert">
        <p>${copy.failed}</p>
        <button class="reflet-submit-btn reflet-retry-btn" data-action="${copy.retryAction}" type="button">Try again</button>
      </div>
    `;
  }
  return renderData(remote.data);
}

function renderEmptyHTML(title: string): string {
  return `<div class="reflet-empty"><p>${title}</p></div>`;
}

function renderLaneHTML(lane: RoadmapLane): string {
  const items = lane.items
    .map(
      (item) => `
        <div class="reflet-feedback-card">
          <div class="reflet-feedback-title">${escapeHtml(item.title)}</div>
          <div class="reflet-feedback-meta">
            <span>${item.voteCount} ${item.voteCount === 1 ? "vote" : "votes"}</span>
          </div>
        </div>
      `
    )
    .join("");

  return `
    <section class="reflet-feedback-list">
      <h4 class="reflet-detail-heading">
        <span class="reflet-feedback-status" style="--reflet-chip-color: ${chipColor(lane.color)}">
          <span class="reflet-feedback-status-dot"></span>
          ${escapeHtml(lane.name)}
        </span>
        <span class="reflet-muted-note">${lane.items.length}</span>
      </h4>
      ${items}
    </section>
  `;
}

export function renderRoadmapHTML(
  roadmap: Remote<RoadmapLane[]> | null
): string {
  return renderRemoteHTML(
    roadmap,
    { failed: "Couldn’t load the roadmap.", retryAction: "retry-roadmap" },
    (lanes) => {
      const filledLanes = lanes.filter((lane) => lane.items.length > 0);
      if (filledLanes.length === 0) {
        return renderEmptyHTML("Nothing on the roadmap yet");
      }
      return `<div class="reflet-feedback-list">${filledLanes.map(renderLaneHTML).join("")}</div>`;
    }
  );
}

function renderReleaseHTML(entry: ChangelogEntry): string {
  const meta = [
    entry.version ? escapeHtml(entry.version) : null,
    entry.publishedAt ? formatDate(entry.publishedAt) : null,
  ].filter((part) => part !== null);
  const items = entry.items
    .map((item) => `<p class="reflet-muted-note">${escapeHtml(item.title)}</p>`)
    .join("");

  return `
    <article class="reflet-feedback-card">
      <h4 class="reflet-feedback-title">${escapeHtml(entry.title)}</h4>
      ${meta.length > 0 ? `<div class="reflet-feedback-meta">${meta.map((part) => `<span>${part}</span>`).join("")}</div>` : ""}
      ${items}
    </article>
  `;
}

export function renderChangelogHTML(
  changelog: Remote<ChangelogEntry[]> | null
): string {
  return renderRemoteHTML(
    changelog,
    { failed: "Couldn’t load the changelog.", retryAction: "retry-changelog" },
    (entries) => {
      if (entries.length === 0) {
        return renderEmptyHTML("No updates published yet");
      }
      return `<div class="reflet-feedback-list">${entries.map(renderReleaseHTML).join("")}</div>`;
    }
  );
}
