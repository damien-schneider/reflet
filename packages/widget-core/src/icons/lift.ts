import type { Markup } from "../dom/markup";
import { trusted } from "../dom/markup";

const ARROW =
  '<path class="lift-arrow" d="M10 4.5l6.25 9c-2.05-.9-4.15-1.35-6.25-1.35-2.1 0-4.2.45-6.25 1.35z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>';
const GROUND =
  '<path class="lift-ground" d="M6.25 16.25a3.75 1.1 0 1 0 7.5 0 3.75 1.1 0 1 0-7.5 0z" fill="currentColor"/>';

/** The mark of a vote: an arrow that leaves the ground once it is given. */
export const liftMark: Markup = trusted(
  `<svg class="lift" aria-hidden="true" viewBox="0 0 20 20" fill="none">${GROUND}${ARROW}</svg>`
);

export const LIFT_CSS = `
.lift{width:20px;height:20px}
.lift-arrow{transition:transform .2s cubic-bezier(.2,.8,.2,1),fill .14s}
.lift-ground{opacity:0;transition:opacity .2s}
[aria-pressed=true] .lift-arrow{fill:currentColor;transform:translateY(-2.5px)}
[aria-pressed=true] .lift-ground{opacity:.22}`;
