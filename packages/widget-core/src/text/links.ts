import type { Markup } from "../dom/markup";
import { html } from "../dom/markup";

const URL_IN_TEXT = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]}'])/;

/** Plain text whose addresses can be followed. */
export const withLinks = (text: string): (Markup | string)[] =>
  text
    .split(URL_IN_TEXT)
    .map((part, index) =>
      index % 2 === 1
        ? html`<a href="${part}" target="_blank" rel="noopener noreferrer">${part}</a>`
        : part
    );
