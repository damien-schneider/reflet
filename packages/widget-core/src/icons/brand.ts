import type { Markup } from "../dom/markup";
import { html, trusted } from "../dom/markup";

const RING =
  "M407 256c0 30-19 52-59 92-40 40-62 59-92 59-30 0-52-19-92-59-40-40-59-62-59-92 0-30 19-52 59-92 40-40 62-59 92-59 30 0 52 19 92 59 40 40 59 62 59 92zM365 256c0 24 1 64-22 87-23 23-63 22-87 22-24 0-64 1-87-22-23-23-22-63-22-87 0-24-1-64 22-87 23-23 63-22 87-22 24 0 64-1 87 22 23 23 22 63 22 87z";

const WORD =
  "M13 150v-97h23v23h1v74zM37 100l-3-24q4-12 12-18 8-7 19-7 4 0 6 1v23q-1-1-3-1-1 0-4 0-14 0-20 6-7 6-7 20zM128 152q-16 0-27-7-12-6-18-17-7-12-7-27 0-15 7-26 6-11 18-17 11-7 26-7 15 0 25 6 11 6 17 17 6 11 6 25 0 3-1 5 0 2 0 5h-83v-17h65l-6 5q0-14-6-21-6-7-17-7-12 0-19 9-8 8-8 24 0 15 8 24 7 8 20 8 7 0 13-3 6-3 8-9h23q-5 14-16 22-11 8-28 8zM197 150v-106q0-16 9-24 9-9 27-9 4 0 6 1 3 0 5 1v18q-1 0-3 0-2-1-5-1-7 0-11 4-4 4-4 11v105zM180 72v-19h62v19zM257 150v-137h24v137zM347 152q-15 0-27-7-11-6-17-17-7-12-7-27 0-15 7-26 6-11 17-17 12-7 27-7 14 0 25 6 11 6 17 17 5 11 5 25 0 3 0 5 0 2 0 5h-83v-17h64l-5 5q0-14-6-21-6-7-17-7-13 0-20 9-7 8-7 24 0 15 7 24 7 8 21 8 7 0 13-3 5-3 8-9h23q-5 14-16 22-12 8-29 8zM453 152q-18 0-26-9-9-8-9-25v-87l24-9v97q0 7 4 10 4 3 12 3 3 0 6 0 2 0 5-1v18q-3 2-7 2-4 1-9 1zM400 72v-19h69v19z";

/** The tile keeps its two colors on every surface, like a sticker. */
const REFLET_LOCKUP = trusted(
  `<svg aria-hidden="true" viewBox="0 0 512 512"><rect width="512" height="512" rx="128" fill="#3c3c30"/><path fill="#f9f9e1" fill-rule="evenodd" d="${RING}"/></svg><svg aria-hidden="true" viewBox="0 0 480 160" fill="currentColor"><path d="${WORD}"/></svg>`
);

/** Where the workspace has not turned it off. */
export const poweredBy = (isHidden: boolean): Markup | null =>
  isHidden
    ? null
    : html`<a class="powered" href="https://www.reflet.app" target="_blank" rel="noopener" aria-label="Powered by Reflet">Powered by ${REFLET_LOCKUP}</a>`;
