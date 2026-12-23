import type { Markup } from "../dom/markup";
import { trusted } from "../dom/markup";

/** The lines of a Phosphor icon, on its 256 grid. */
const lines = (path: string): Markup =>
  trusted(
    `<svg aria-hidden="true" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`
  );

export const arrowLeftIcon = lines('<path d="M216 128H40m72-72-72 72 72 72"/>');
export const arrowUpRightIcon = lines(
  '<path d="M64 192 192 64M88 64h104v104"/>'
);
export const caretDownIcon = lines('<path d="m208 96-80 80-80-80"/>');
export const chatIcon = lines(
  '<path d="M79.9 211.1a96 96 0 1 0-35-35l-12.5 37.4a8 8 0 0 0 10.1 10.1Z"/>'
);
export const checkIcon = lines('<path d="m40 144 56 56L224 72"/>');
export const closeIcon = lines('<path d="M200 56 56 200M200 200 56 56"/>');
export const fileIcon = lines(
  '<path d="M200 224H56a8 8 0 0 1-8-8V40a8 8 0 0 1 8-8h96l56 56v128a8 8 0 0 1-8 8ZM152 32v56h56"/>'
);
export const lightbulbIcon = lines(
  '<path d="M88 232h80M208 104a79.9 79.9 0 0 1-30.6 62.9A24.3 24.3 0 0 0 168 186v6a8 8 0 0 1-8 8H96a8 8 0 0 1-8-8v-6a24.1 24.1 0 0 0-9.3-19A79.9 79.9 0 0 1 48 104.5 80 80 0 1 1 208 104ZM136 56c20 3.4 36.6 20 40 40"/>'
);
export const mailIcon = lines(
  '<path d="M32 56h192v136a8 8 0 0 1-8 8H40a8 8 0 0 1-8-8Zm192 0-96 88-96-88"/>'
);
export const paperclipIcon = lines(
  '<path d="m160 80-83.3 84.7a16 16 0 0 0 22.6 22.6l99.3-100.7a32 32 0 0 0-45.2-45.2L54.1 142.1a48 48 0 0 0 67.8 67.8L204 128"/>'
);
export const plusIcon = lines('<path d="M40 128h176M128 40v176"/>');
export const searchIcon = lines(
  '<circle cx="116" cy="116" r="84"/><path d="M175.4 175.4 224 224"/>'
);
export const sparkleIcon = lines(
  '<path d="M84.3 171.7 29.6 151.5a8 8 0 0 1 0-15l54.7-20.2a8 8 0 0 0 4.7-4.7l20.2-54.7a8 8 0 0 1 15 0l20.2 54.7a8 8 0 0 0 4.7 4.7l54.7 20.2a8 8 0 0 1 0 15l-54.7 20.2a8 8 0 0 0-4.7 4.7l-20.2 54.7a8 8 0 0 1-15 0L89 176.4a8 8 0 0 0-4.7-4.7ZM176 16v48M224 72v32M152 40h48M208 88h32"/>'
);
export const warningIcon = lines(
  '<circle cx="128" cy="128" r="96"/><path d="M128 80v56m0 36v.1"/>'
);
