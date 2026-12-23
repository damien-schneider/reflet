import { expect, test } from "@playwright/test";
import { openPanel } from "./open-devtools";

const MOVE_PANEL = /Move panel/;
const MOVE_BUTTON = /Move Reflet devtools/;

test.describe("Reflet devtools: the panel and its toolbar", () => {
  test.use({ reducedMotion: "reduce", viewport: { height: 900, width: 1440 } });

  test("opens the panel full height and resizes it by its edges", async ({
    page,
  }) => {
    await page.goto("/sdk-demo");
    await openPanel(page);
    const sheet = page.getByRole("complementary", { name: "Reflet devtools" });
    await expect(sheet).toBeVisible();
    const viewport = page.viewportSize();
    const opened = await sheet.boundingBox();
    if (!(opened && viewport)) {
      throw new Error("Devtools panel missing");
    }
    expect(opened.height).toBeGreaterThan(viewport.height - 30);

    const dragBy = async (name: string, dx: number, dy: number) => {
      const handle = await page.getByRole("button", { name }).boundingBox();
      if (!handle) {
        throw new Error(`${name} missing`);
      }
      const x = handle.x + handle.width / 2;
      const y = handle.y + handle.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y + dy, { steps: 6 });
      await page.mouse.up();
    };

    await dragBy("Resize panel width (double-click to reset)", -120, 0);
    await dragBy("Resize panel height (double-click for full height)", 0, -300);
    const resized = await sheet.boundingBox();
    expect(Math.round(resized?.width ?? 0)).toBe(
      Math.round(opened.width + 120)
    );
    expect(Math.round(resized?.height ?? 0)).toBe(
      Math.round(opened.height - 300)
    );

    await page.reload();
    await openPanel(page);
    await expect
      .poll(async () => Math.round((await sheet.boundingBox())?.height ?? 0))
      .toBe(Math.round(opened.height - 300));

    await page
      .getByRole("button", {
        name: "Resize panel height (double-click for full height)",
      })
      .dblclick();
    await expect
      .poll(async () => Math.round((await sheet.boundingBox())?.height ?? 0))
      .toBe(Math.round(opened.height));
  });

  test("drags the toolbar, keeps it there across reloads, and resets on double-click", async ({
    page,
  }) => {
    await page.goto("/sdk-demo");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const bar = page.getByRole("toolbar", { name: "Reflet devtools" });
    const grip = page.getByRole("button", { name: MOVE_BUTTON });
    const start = await bar.boundingBox();
    const handle = await grip.boundingBox();
    if (!(start && handle)) {
      throw new Error("Devtools toolbar missing");
    }

    await page.mouse.move(handle.x + 5, handle.y + 5);
    await page.mouse.down();
    await page.mouse.move(400, 300, { steps: 8 });
    await page.mouse.up();
    const moved = await bar.boundingBox();
    expect(Math.abs((moved?.y ?? 0) - start.y)).toBeGreaterThan(200);

    await page.reload();
    await expect
      .poll(async () => Math.round((await bar.boundingBox())?.y ?? 0))
      .toBe(Math.round(moved?.y ?? 0));

    await grip.dblclick();
    await expect
      .poll(async () => Math.round((await bar.boundingBox())?.y ?? 0))
      .toBe(Math.round(start.y));
  });

  test("moves the panel by its header, fits smaller windows, and returns when the window grows", async ({
    page,
  }) => {
    await page.goto("/sdk-demo");
    await openPanel(page);
    const sheet = page.getByRole("complementary", { name: "Reflet devtools" });
    const bar = page.getByRole("toolbar", { name: "Reflet devtools" });
    const docked = await sheet.boundingBox();
    const header = await page
      .getByRole("button", { name: MOVE_PANEL })
      .boundingBox();
    if (!(docked && header)) {
      throw new Error("Devtools panel missing");
    }
    await expect(bar).toBeHidden();

    await page.mouse.move(header.x + header.width - 60, header.y + 10);
    await page.mouse.down();
    await page.mouse.move(header.x + header.width - 460, header.y + 10, {
      steps: 8,
    });
    await page.mouse.up();
    const movedX = Math.round(docked.x - 400);
    await expect
      .poll(async () => Math.round((await sheet.boundingBox())?.x ?? 0))
      .toBe(movedX);

    await page.setViewportSize({ height: 700, width: 900 });
    await expect
      .poll(async () => {
        const box = await sheet.boundingBox();
        return Boolean(box && box.x >= 0 && box.x + box.width <= 900);
      })
      .toBe(true);
    expect(Math.round((await sheet.boundingBox())?.height ?? 0)).toBe(676);

    await page.setViewportSize({ height: 900, width: 1440 });
    await expect
      .poll(async () => Math.round((await sheet.boundingBox())?.x ?? 0))
      .toBe(movedX);

    await page
      .getByRole("button", { name: MOVE_PANEL })
      .dblclick({ position: { x: header.width - 60, y: 10 } });
    await expect
      .poll(async () => Math.round((await sheet.boundingBox())?.x ?? 0))
      .toBe(Math.round(docked.x));
  });
});
