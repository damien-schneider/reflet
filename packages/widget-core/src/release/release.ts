import type { Guard } from "../api/client";
import { hasStrings, isArrayOf, isRecord } from "../api/client";
import type { Markup } from "../dom/markup";
import { html, trusted } from "../dom/markup";
import { arrowUpRightIcon } from "../icons/icons";
import { stageMark } from "../icons/stage";
import { firstImageOf, introOf } from "../text/markdown";
import { formatDay } from "../text/time";

export interface Release {
  /** Markdown. */
  description?: string;
  id: string;
  /** The requests it answers. */
  items: { id: string; title: string }[];
  publishedAt?: number;
  title: string;
  version?: string;
}

const isTitled = (data: unknown): data is { id: string; title: string } =>
  hasStrings(data, ["id", "title"]);

const isRelease: Guard<Release> = (data): data is Release =>
  hasStrings(data, ["id", "title"]) &&
  isRecord(data) &&
  (data.description === undefined || typeof data.description === "string") &&
  (data.publishedAt === undefined || typeof data.publishedAt === "number") &&
  (data.version === undefined || typeof data.version === "string") &&
  isArrayOf(isTitled)(data.items);

export const isReleaseList = isArrayOf(isRelease);

interface ReleaseView {
  /** The host page handles a click on a release. */
  isButton?: boolean;
  isNew: boolean;
  /** The page of all the notes. The link goes to this release on it. */
  notesUrl?: string | null;
}

const meta = (release: Release, isNew: boolean): Markup => {
  const parts = [
    release.publishedAt ? formatDay(release.publishedAt) : null,
    release.version,
  ].filter(Boolean);
  return html`<p class="release-meta">${isNew && html`<span class="release-new">New</span>`}${parts.join(" · ")}</p>`;
};

const shipped = (items: Release["items"]): Markup =>
  html`<ul class="release-items">${items.map(
    (item) => html`<li>${stageMark("completed")}<span>${item.title}</span></li>`
  )}</ul>`;

const contents = (release: Release, { isNew }: ReleaseView): Markup => {
  const text = introOf(release.description ?? "");
  const image = firstImageOf(release.description ?? "");
  return html`${
    image &&
    html`<img class="release-image" src="${image}" alt="" loading="lazy" referrerpolicy="no-referrer">`
  }${meta(release, isNew)}<h3 class="release-title">${release.title}</h3>${
    text && html`<p class="release-text">${text}</p>`
  }${release.items.length > 0 && shipped(release.items)}`;
};

export const renderRelease = (release: Release, view: ReleaseView): Markup => {
  const { isButton = false, notesUrl = null } = view;
  return html`<article class="release" data-key="${release.id}">${contents(release, view)}${
    isButton &&
    html`<button class="text-button release-link" type="button" data-action="release" data-id="${release.id}">${arrowUpRightIcon}Read more<span class="sr"> about ${release.title}</span></button>`
  }${
    !isButton &&
    notesUrl &&
    html`<a class="text-button release-link" href="${notesUrl}#release-${release.id}" target="_blank" rel="noopener">${arrowUpRightIcon}View release notes<span class="sr">: ${release.title}</span></a>`
  }</article>`;
};

/** The shape of two releases, while they load. */
export const releaseBones: Markup = html`<div role="status" aria-label="Loading release notes">${[
  0, 1,
].map(() =>
  trusted(
    '<div class="release"><div class="bone" style="width:96px;height:14px"></div><div class="bone" style="width:70%;height:20px"></div><div class="bone" style="height:44px"></div></div>'
  )
)}</div>`;

export const RELEASE_CSS = `
.release{display:flex;flex-direction:column;gap:8px;padding:20px 4px}
.release:first-child{padding-top:4px}
.release+.release{border-top:1px solid var(--rf-line)}
.release-image{width:100%;max-height:200px;margin-bottom:8px;border-radius:16px;background:var(--rf-well);object-fit:cover}
.release-meta{display:flex;align-items:center;gap:8px;color:var(--rf-muted);font-size:13px;line-height:20px}
.release-new{padding:0 7px;border-radius:6px;background:var(--rf-pill);color:var(--rf-olive-text);font-size:12px;font-weight:500}
.release-title{color:var(--rf-title);font-size:18px;font-weight:600;line-height:24px;letter-spacing:-.02em}
.release-text{display:-webkit-box;white-space:pre-line;overflow:hidden;color:var(--rf-body);font-size:15px;line-height:23px;-webkit-box-orient:vertical;-webkit-line-clamp:5}
.release-items{display:grid;gap:4px;color:var(--rf-muted);font-size:13px;line-height:20px}
.release-items li{display:flex;gap:8px}
.release-items svg{margin-top:3px;font-size:14px}
.release-link{display:inline-flex;align-items:center;align-self:flex-start;gap:6px;text-decoration:none}`;
