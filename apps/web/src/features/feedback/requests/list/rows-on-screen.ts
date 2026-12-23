import type { RequestId } from "@/features/feedback/workspace/types";

const ROW = "[data-request-id]";
const LINK = "[data-request-link]";

export const rowsOnScreen = (): HTMLElement[] =>
  Array.from(document.querySelectorAll<HTMLElement>(ROW));

export const rowAround = (element: Element | null): HTMLElement | null =>
  element?.closest<HTMLElement>(ROW) ?? null;

export const rowUnderPointer = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(`${ROW}:hover`);

const linkIn = (row: HTMLElement | undefined): HTMLElement | null =>
  row?.querySelector<HTMLElement>(LINK) ?? null;

export const linkOfRow = (id: RequestId): HTMLElement | null =>
  linkIn(rowsOnScreen().find(({ dataset }) => dataset.requestId === id));

export const goToRow = (row: HTMLElement): void => {
  linkIn(row)?.focus({ preventScroll: true });
  row.scrollIntoView({ block: "nearest" });
};
