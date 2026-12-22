import type { Page } from "@playwright/test";

/** The file the demo page is written in, as the devtools show it. */
export const DEMO_SOURCE = "apps/web/src/features/sdk-demo/sdk-demo.tsx";
export const PICK_BUTTON = /Pick an element/;
export const FIRST_PIN = /^Note 1:/;

const OPEN_PANEL = /^Open the Reflet panel/;
const NOTES_TAB = /^Notes/;

export async function openPanel(page: Page) {
  await page.getByRole("button", { name: OPEN_PANEL }).click();
}

export async function openNotes(page: Page) {
  await openPanel(page);
  await page.getByRole("tab", { name: NOTES_TAB }).click();
}
