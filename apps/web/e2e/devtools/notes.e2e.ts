import { expect, test } from "@playwright/test";
import {
  DEMO_SOURCE,
  FIRST_PIN,
  openNotes,
  PICK_BUTTON,
} from "./open-devtools";

test.describe("Reflet devtools: notes", () => {
  test.use({ reducedMotion: "reduce", viewport: { height: 900, width: 1440 } });

  test("a note pins at once, and a reload mid-lookup still ends with its source", async ({
    page,
  }) => {
    let releaseSource: () => void = () => undefined;
    const sourceHeld = new Promise<void>((resolve) => {
      releaseSource = resolve;
    });
    await page.route("**/api/reflet-devtools/source**", async (route) => {
      await sourceHeld;
      await route.continue();
    });
    await page.goto("/sdk-demo");
    await page.getByRole("button", { name: PICK_BUTTON }).click();
    await page.getByRole("button", { name: "Manage plan" }).click();
    await page
      .getByRole("textbox", { name: "Dev note" })
      .fill("Say where this button leads");
    await page.keyboard.press("Enter");

    const pin = page.getByRole("button", { name: FIRST_PIN });
    await expect(pin).toHaveText("1");
    await expect(pin).toHaveAttribute("data-locating", "true");
    await expect(
      page.getByRole("complementary", { name: "Reflet devtools" })
    ).toHaveCount(0);

    await page.unroute("**/api/reflet-devtools/source**");
    releaseSource();
    await page.reload();
    await expect(page.getByRole("button", { name: FIRST_PIN })).toHaveAttribute(
      "data-locating",
      "false"
    );
    await page.getByRole("button", { name: FIRST_PIN }).click();
    const popover = page.getByRole("dialog", { name: "Note 1" });
    await expect(popover.locator(".dt-note-text")).toHaveText(
      "Say where this button leads"
    );
    await expect(popover.locator(".dt-source")).toContainText(DEMO_SOURCE);
    await page.keyboard.press("Escape");
    await expect(popover).toHaveCount(0);

    await openNotes(page);
    await expect(page.locator(".dt-card .dt-pin-badge")).toHaveText("1");
  });

  test("clears notes into a one-day archive that can be restored", async ({
    page,
  }) => {
    await page.goto("/sdk-demo");
    await page.getByRole("button", { name: PICK_BUTTON }).click();
    await page.getByRole("heading", { name: "Plans & billing" }).click();
    await page.getByRole("textbox", { name: "Dev note" }).fill("Keep me");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: FIRST_PIN })).toBeVisible();

    await openNotes(page);
    await page.getByRole("button", { name: "Clear notes" }).click();
    await expect(page.getByRole("button", { name: FIRST_PIN })).toHaveCount(0);
    await expect(page.locator(".dt-archived")).toContainText("1 cleared note");

    await page.getByRole("button", { name: "Restore" }).click();
    await expect(page.getByRole("button", { name: FIRST_PIN })).toBeVisible();

    await page.getByRole("button", { name: "Clear notes" }).click();
    await page.evaluate(async () => {
      const database = await new Promise<IDBDatabase>((resolve) => {
        const request = indexedDB.open("reflet-devtools");
        request.onsuccess = () => resolve(request.result);
      });
      const store = database
        .transaction("notes", "readwrite")
        .objectStore("notes");
      await new Promise<void>((resolve) => {
        const all = store.getAll();
        all.onsuccess = () => {
          for (const note of all.result) {
            store.put({
              ...note,
              archivedAt: Date.now() - 25 * 60 * 60 * 1000,
            });
          }
          resolve();
        };
      });
    });
    await page.reload();
    await openNotes(page);
    await expect(
      page.getByRole("heading", { name: "No notes yet" })
    ).toBeVisible();
    await expect(page.locator(".dt-archived")).toHaveCount(0);
  });

  test("reports a failed send and retries it without filing twice", async ({
    page,
  }) => {
    let createCalls = 0;
    let boardIsDown = true;
    await page.route("**/api/reflet-devtools/status", (route) =>
      route.fulfill({
        json: {
          board: { kind: "secretKey" },
          editor: "vscode",
          machineAccounts: [],
          marker: "reflet-devtools",
        },
      })
    );
    await page.route("**/proxy/api/v1/feedback/create", (route) => {
      createCalls++;
      return boardIsDown
        ? route.fulfill({ json: { error: "Board is down" }, status: 500 })
        : route.fulfill({ json: { feedbackId: "fb_1", isApproved: false } });
    });
    await page.route("**/proxy/api/v1/feedback/screenshot/**", (route) =>
      route.fulfill({ json: { screenshotId: "s", uploadUrl: "/nowhere" } })
    );
    await page.goto("/sdk-demo");
    await page.getByRole("button", { name: PICK_BUTTON }).click();
    await page.getByRole("heading", { name: "Plans & billing" }).click();
    await page.getByRole("textbox", { name: "Dev note" }).fill("Rename this");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: FIRST_PIN })).toHaveAttribute(
      "data-locating",
      "false"
    );

    await openNotes(page);
    await page.getByRole("button", { name: "Add 1 to board" }).click();
    const notice = page.locator(".dt-notice");
    await expect(notice).toContainText('"Rename this" was not sent');
    await expect(notice).toContainText("Board is down");
    await expect(page.locator(".dt-chip")).toHaveCount(0);

    boardIsDown = false;
    await notice.getByRole("button", { name: "Retry" }).click();
    await expect(page.locator(".dt-chip")).toHaveText("On the board");
    expect(createCalls).toBe(2);
  });
});
