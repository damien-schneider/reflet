import { expect, test } from "@playwright/test";

const PATHS = ["/", "/features", "/integrations", "/pricing", "/blog"];

test("no marketing page scrolls sideways at any width", async ({ page }) => {
  test.slow();
  for (const path of PATHS) {
    await page.goto(path);
    for (const width of [1440, 900, 390, 320]) {
      await page.setViewportSize({ height: 900, width });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${path} at ${width}`
      ).toBeLessThanOrEqual(width);
    }
  }
});

test("the first Tab offers to skip the navigation", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await skip.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
});

test("the phone menu opens, closes with Escape and gives the focus back", async ({
  page,
}) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Open the menu" });
  await trigger.click();
  const menu = page.getByRole("dialog");
  await expect(menu.getByRole("link", { name: "Pricing" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("a phone gets touch targets of at least 44 pixels in the hero", async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { height: 844, width: 390 },
  });
  const page = await context.newPage();
  await page.goto("/");
  const heights = await page
    .getByRole("toolbar", { name: "Try it" })
    .getByRole("button")
    .evaluateAll((buttons) =>
      buttons.map((button) => button.getBoundingClientRect().height)
    );
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
  await context.close();
});
