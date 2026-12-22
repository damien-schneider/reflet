import type { Markup } from "@reflet/widget-core/dom/markup";
import { html } from "@reflet/widget-core/dom/markup";
import { closeIcon } from "@reflet/widget-core/icons/icons";
import type { Release } from "@reflet/widget-core/release/release";
import { firstImageOf, introOf } from "@reflet/widget-core/text/markdown";
import { formatDay } from "@reflet/widget-core/text/time";

/** The newest release, for somebody who has not seen it. Dismissed once, it stays away. */
export const renderCard = (
  release: Release,
  { side, unreadCount }: { side: "left" | "right"; unreadCount: number }
): Markup => {
  const description = release.description ?? "";
  const image = firstImageOf(description);
  const text = introOf(description);
  return html`<section class="card ${side}" aria-label="New release">${
    image &&
    html`<img class="release-image" src="${image}" alt="" loading="lazy" referrerpolicy="no-referrer">`
  }<div class="card-top"><p class="release-meta"><span class="release-new">New</span>${release.publishedAt && formatDay(release.publishedAt)}</p><button class="icon-button" type="button" data-action="dismiss" aria-label="Dismiss">${closeIcon}</button></div><h2 class="release-title">${release.title}</h2>${
    text && html`<p class="card-text">${text}</p>`
  }<button class="text-button card-open" type="button" data-action="open" aria-haspopup="dialog">${
    unreadCount > 1 ? `See ${unreadCount} updates` : "Read more"
  }</button></section>`;
};
