import type { Markup } from "../dom/markup";
import { html, trusted } from "../dom/markup";
import {
  REFLET_RING,
  REFLET_SITE,
  REFLET_TILE,
  REFLET_WORD,
} from "./brand-paths";

const REFLET_LOCKUP = trusted(
  `<svg aria-hidden="true" viewBox="0 0 512 512"><rect width="512" height="512" rx="128" fill="${REFLET_TILE.tile}"/><path fill="${REFLET_TILE.mark}" fill-rule="evenodd" d="${REFLET_RING}"/></svg><svg aria-hidden="true" viewBox="0 0 480 160" fill="currentColor"><path d="${REFLET_WORD}"/></svg>`
);

/** Where the workspace has not turned it off. */
export const poweredBy = (isHidden: boolean): Markup | null =>
  isHidden
    ? null
    : html`<a class="powered" href="${REFLET_SITE}" target="_blank" rel="noopener" aria-label="Powered by Reflet">Powered by ${REFLET_LOCKUP}</a>`;
