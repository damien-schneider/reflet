import { closeIcon, emptyIcon, megaphoneIcon, sparkleIcon } from "./icons";
import type { ChangelogEntry } from "./types";
import { escapeHtml, formatDate, markdownToPlainText } from "./widget-utils";

export interface PanelView {
  entries: ChangelogEntry[];
  /** Entries are buttons only when the host page handles entry clicks. */
  entriesClickable: boolean;
  error: string | null;
  isLoading: boolean;
  /** Last-seen timestamp from before the panel opened; newer entries get "New". */
  lastSeen: number;
  panelType: "popup" | "trigger";
  showBranding: boolean;
}

/** The floating card only announces unread updates; once read it stays hidden. */
export function renderCardModeHTML(
  entries: ChangelogEntry[],
  unreadCount: number,
  position: string | undefined
): string {
  const latest = entries[0];
  if (!latest || unreadCount === 0) {
    return "";
  }

  return `
    <div class="reflet-changelog-card ${position}">
      <button class="reflet-changelog-card-open" data-action="open-panel" type="button" aria-label="What's New: ${escapeHtml(latest.title)}"></button>
      <div class="reflet-changelog-card-header">
        <span class="reflet-changelog-card-icon">${megaphoneIcon}</span>
        <span class="reflet-changelog-card-label">What's New</span>
        <span class="reflet-changelog-card-badge">${unreadCount}</span>
      </div>
      <button class="reflet-changelog-card-dismiss" data-action="dismiss" type="button" aria-label="Dismiss">${closeIcon}</button>
      <div class="reflet-changelog-card-body">
        <div class="reflet-changelog-card-title">${escapeHtml(latest.title)}</div>
        ${latest.version ? `<div class="reflet-changelog-card-version">${escapeHtml(latest.version)}</div>` : ""}
      </div>
    </div>
  `;
}

export function renderPanelHTML(view: PanelView): string {
  const { error, isLoading, panelType, showBranding } = view;
  const overlayStart =
    panelType === "popup"
      ? `<div class="reflet-changelog-overlay" data-action="close">`
      : "";
  const overlayEnd = panelType === "popup" ? "</div>" : "";

  return `
    ${overlayStart}
    <div class="reflet-changelog-panel ${panelType}" role="dialog" aria-modal="${panelType === "popup"}" aria-label="What's New">
      <div class="reflet-changelog-panel-header">
        <div class="reflet-changelog-panel-header-left">
          <span class="reflet-changelog-panel-icon">${megaphoneIcon}</span>
          <h3 class="reflet-changelog-panel-title">What's New</h3>
        </div>
        <button class="reflet-changelog-close-btn" data-action="close" type="button" aria-label="Close">${closeIcon}</button>
      </div>

      ${error ? renderErrorHTML(error) : ""}
      ${isLoading ? renderLoadingHTML() : ""}
      ${isLoading || error ? "" : renderEntriesListHTML(view)}

      ${showBranding ? renderPoweredByHTML() : ""}
    </div>
    ${overlayEnd}
  `;
}

function renderPoweredByHTML(): string {
  return `
      <div class="reflet-changelog-footer">
        Powered by <a href="https://reflet.app" target="_blank" rel="noopener">Reflet</a>
      </div>
  `;
}

function renderEntriesListHTML({
  entries,
  entriesClickable,
  lastSeen,
}: PanelView): string {
  if (entries.length === 0) {
    return `
      <div class="reflet-changelog-empty">
        <div class="reflet-changelog-empty-icon">${emptyIcon}</div>
        <p>No updates yet</p>
        <p class="reflet-changelog-empty-note">Check back later for product updates.</p>
      </div>
    `;
  }

  const opening = entriesClickable
    ? '<button class="reflet-changelog-entry" type="button"'
    : '<article class="reflet-changelog-entry static"';
  const closing = entriesClickable ? "</button>" : "</article>";
  let html = '<div class="reflet-changelog-list">';
  for (const entry of entries) {
    html += `
      ${opening} data-entry-id="${escapeHtml(entry.id)}">
        ${renderEntryBodyHTML(entry, lastSeen)}
      ${closing}
    `;
  }
  html += "</div>";
  return html;
}

function renderEntryBodyHTML(entry: ChangelogEntry, lastSeen: number): string {
  const isNew = Boolean(entry.publishedAt && entry.publishedAt > lastSeen);
  const description = entry.description
    ? markdownToPlainText(entry.description)
    : "";
  const feedbackItems = entry.items
    .map(
      (item) =>
        `<span class="reflet-changelog-entry-feedback-item">${escapeHtml(item.title)}</span>`
    )
    .join("");

  return `
    <span class="reflet-changelog-entry-header">
      ${entry.version ? `<span class="reflet-changelog-entry-version">${escapeHtml(entry.version)}</span>` : ""}
      ${entry.publishedAt ? `<span class="reflet-changelog-entry-date">${formatDate(entry.publishedAt)}</span>` : ""}
      ${isNew ? `<span class="reflet-changelog-entry-new">${sparkleIcon} New</span>` : ""}
    </span>
    <span class="reflet-changelog-entry-title">${escapeHtml(entry.title)}</span>
    ${description ? `<span class="reflet-changelog-entry-description">${escapeHtml(description)}</span>` : ""}
    ${feedbackItems ? `<span class="reflet-changelog-entry-feedback">${feedbackItems}</span>` : ""}
  `;
}

function renderLoadingHTML(): string {
  return `
    <div class="reflet-changelog-loading" role="status" aria-label="Loading updates">
      <div class="reflet-changelog-spinner"></div>
    </div>
  `;
}

function renderErrorHTML(error: string): string {
  return `
    <div class="reflet-changelog-error" role="alert">
      <p>${escapeHtml(error)}</p>
      <button class="reflet-changelog-retry-btn" data-action="retry" type="button">Retry</button>
    </div>
  `;
}
