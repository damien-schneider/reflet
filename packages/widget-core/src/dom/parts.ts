import { closeIcon } from "../icons/icons";
import type { Markup } from "./markup";
import { html } from "./markup";

const PICTURE = /^(?:https?:\/\/|data:image\/)/;

/** Anything else than a picture on the web is left out. */
const isPicture = (url: string | null | undefined): url is string =>
  typeof url === "string" && PICTURE.test(url);

const initialOf = (name: string | null | undefined): string =>
  [...(name?.trim() ?? "")][0]?.toUpperCase() ?? "?";

/** The workspace: its logo, or its initial when it has none. Its name is written next to it. */
export const workspaceLogo = ({
  logo,
  name,
}: {
  logo?: string | null;
  name: string;
}): Markup =>
  isPicture(logo)
    ? html`<img class="logo" src="${logo}" alt="">`
    : html`<span class="logo" aria-hidden="true">${initialOf(name)}</span>`;

interface Face {
  image?: string | null;
  name?: string | null;
}

/** A person. Decorative: the name is always written, or read, beside it. */
export const avatar = ({ image, name }: Face, size: number): Markup => {
  const box = `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.44)}px;line-height:${size}px`;
  return isPicture(image)
    ? html`<img class="avatar" style="${box}" src="${image}" alt="" loading="lazy" referrerpolicy="no-referrer">`
    : html`<span class="avatar" style="${box}" aria-hidden="true">${initialOf(name)}</span>`;
};

export const closeButton = (label = "Close"): Markup =>
  html`<button class="icon-button" type="button" data-action="close" aria-label="${label}">${closeIcon}</button>`;

/** Shown in place of content: what happened, what to do, and the way to do it. */
export const message = ({
  action,
  detail,
  role,
  title,
}: {
  action?: Markup | null;
  detail?: string;
  role?: "alert" | "status";
  title: string;
}): Markup =>
  html`<div class="message" ${role ? html`role="${role}"` : null}><strong>${title}</strong>${detail}${action}</div>`;

export const retryButton = (action: string): Markup =>
  html`<button class="button pill" type="button" data-action="${action}">Try again</button>`;
