import type { Markup } from "../dom/markup";
import { trusted } from "../dom/markup";

/**
 * The round marks of the portal (apps/web/src/components/request/stage), so a
 * stage looks the same in the widget and on the board it comes from.
 */
const STAGE_MARKS = {
  closed: {
    mark: '<path d="M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2ZM10 6l-4 4M10 10 6 6"/>',
    tone: "muted",
  },
  completed: {
    mark: '<path d="M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2ZM5.5 8.5 7 10l3.5-3.5"/>',
    tone: "olive",
  },
  in_progress: {
    mark: '<path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z"/><path d="M8 1.5a6.5 6.5 0 0 0 0 13Z" fill="currentColor"/>',
    tone: "ochre",
  },
  open: {
    mark: '<path d="M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2Z"/>',
    tone: "muted",
  },
  planned: {
    mark: '<path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z"/><circle cx="8" cy="8" r="1.5" fill="currentColor"/>',
    tone: "ink",
  },
  under_review: {
    mark: '<path stroke-dasharray="2.4 2.3" d="M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2Z"/>',
    tone: "muted",
  },
} as const;

const isStage = (status: string): status is keyof typeof STAGE_MARKS =>
  Object.hasOwn(STAGE_MARKS, status);

/** The mark of a stage. One we don't know yet reads as not started. */
export const stageMark = (status: string): Markup => {
  const { mark, tone } = STAGE_MARKS[isStage(status) ? status : "open"];
  return trusted(
    `<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" style="color:var(--rf-${tone})">${mark}</svg>`
  );
};
