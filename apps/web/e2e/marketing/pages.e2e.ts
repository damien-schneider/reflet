import type { Locator, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

const PAGES = [
  { path: "/features", title: /features/i },
  { path: "/integrations", title: /integrations/i },
  { path: "/pricing", title: /pricing/i },
  { path: "/security", title: /security/i },
  { path: "/terms", title: /terms/i },
  { path: "/privacy", title: /privacy/i },
  { path: "/cookies", title: /cookie/i },
] as const;

const PRIVACY_URL = /\/privacy$/;
const YEARLY = /yearly/i;
const ONLY_PRO = /only what pro adds/i;
const DARK_MODE_VOTE = /Vote for Dark mode/;
const DARK_MODE_48 = /Dark mode.*48 votes/;
const BOARD = /feedback board/;
const AGENT = /coding agent/;
const STATUS_PAGE = /status page/;
const FALSE_CLAIMS = /open[\s-]source|most popular/i;

const example = (page: Page, name: RegExp): Locator =>
  page.getByRole("figure", { name });

const openFeatures = async (page: Page, name: RegExp) => {
  await page.goto("/features");
  const figure = example(page, name);
  await figure.scrollIntoViewIfNeeded();
  return figure;
};

for (const { path, title } of PAGES) {
  test(`${path} says what it is, once, and fits a phone`, async ({ page }) => {
    await page.setViewportSize({ height: 844, width: 390 });
    await page.goto(path);
    await expect(page).toHaveTitle(title);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(`${path}$`)
    );
    const graphs = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    expect(graphs.join("")).toContain(`"name":"Reflet"`);
    expect(graphs.join("")).toContain("BreadcrumbList");
    await expect(page.locator("main")).not.toContainText(FALSE_CLAIMS);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(390);
  });
}

test("the yearly switch changes the price and states the real saving", async ({
  page,
}) => {
  await page.goto("/pricing");
  // The first text is the one read aloud. The digits next to it are drawn.
  const price = page.getByTestId("pro-price").locator("span").first();
  const yearly = page.getByRole("switch", { name: YEARLY });
  await expect(yearly).toBeChecked();
  await expect(price).toHaveText("€12.50");
  await expect(
    page.getByText("Pro costs €150 a year. You keep €30.")
  ).toBeVisible();
  await yearly.press("Space");
  await expect(yearly).not.toBeChecked();
  await expect(price).toHaveText("€15");
  await expect(
    page.getByRole("link", { name: "Get started with Pro" }).first()
  ).toHaveAttribute(
    "href",
    "/auth/sign-in?redirect=%2Fdashboard%2Fstart-pro%2Fmonthly"
  );
  await expect(
    page.getByText("Pro costs €180 a year. Pay yearly and keep €30.")
  ).toBeVisible();
});

test("the comparison can show only what Pro adds", async ({ page }) => {
  await page.goto("/pricing");
  const table = page.getByRole("table");
  await expect(table.getByText("REST API and webhooks")).toBeVisible();
  await page.getByRole("switch", { name: ONLY_PRO }).click();
  await expect(table.getByText("REST API and webhooks")).toHaveCount(0);
  await expect(table.getByText("Your own domain")).toBeVisible();
});

test("a vote counts in the board and in the form", async ({ page }) => {
  const board = await openFeatures(page, BOARD);
  const vote = board.getByRole("button", { name: DARK_MODE_VOTE });
  await expect(vote).toHaveCount(2);
  await vote.first().press("Enter");
  await expect(
    board.getByRole("button", { name: DARK_MODE_48, pressed: true })
  ).toHaveCount(2);
});

test("the agent claims a request and ships it", async ({ page }) => {
  const terminal = await openFeatures(page, AGENT);
  const shipped = terminal.getByText("Shipped", { exact: true });
  const again = terminal.getByRole("button", { name: "Run again" });
  const skip = terminal.getByRole("button", { name: "Skip to the end" });
  // It may already play from scrolling to it. A click before React is ready is lost.
  await expect(async () => {
    if (await again.isVisible()) {
      await again.click({ timeout: 500 });
    }
    await expect(skip).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(terminal.getByText("In progress")).toBeVisible();
  await expect(shipped).toHaveCount(0);
  await skip.click();
  await expect(shipped).toBeVisible();
});

test("with less motion the examples stand finished", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const terminal = await openFeatures(page, AGENT);
  await expect(terminal.getByText("Shipped", { exact: true })).toBeVisible();
  await expect(terminal.getByRole("button")).toHaveCount(0);
});

test("the uptime strip explains a day by pointer and by keyboard", async ({
  page,
}) => {
  const status = await openFeatures(page, STATUS_PAGE);
  const day = status.getByRole("slider", { name: "Day" });
  await day.scrollIntoViewIfNeeded();
  const box = await day.boundingBox();
  if (!box) {
    throw new Error("The strip has no size");
  }
  await expect(async () => {
    await page.mouse.move(box.x + 2, box.y - 10);
    await page.mouse.move(box.x + 2, box.y + box.height / 2);
    await expect(status.getByText("Nothing went wrong")).toBeVisible({
      timeout: 500,
    });
  }).toPass();
  await page.mouse.move(0, 0);
  const before = await day.getAttribute("aria-valuetext");
  await day.press("ArrowRight");
  await expect(day).not.toHaveAttribute("aria-valuetext", before ?? "");
});

test("addresses from the old features page still land on their step", async ({
  page,
}) => {
  for (const anchor of ["ai", "widget", "github", "realtime", "api"]) {
    await page.goto(`/features#${anchor}`);
    await expect(page.locator(`[id="${anchor}"]`)).toBeInViewport();
  }
});

test("the legal documents lead to each other and to their sections", async ({
  page,
}) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/terms");
  await page.getByText("Contents", { exact: true }).click();
  await page
    .getByRole("navigation", { name: "Contents" })
    .getByRole("link")
    .last()
    .click();
  await expect(
    page.getByRole("article").getByRole("heading", { level: 2 }).last()
  ).toBeInViewport();
  await page
    .getByRole("navigation", { name: "Legal documents" })
    .getByRole("link", { name: "Privacy" })
    .click();
  await expect(page).toHaveURL(PRIVACY_URL);
  await expect(
    page.getByRole("link", { exact: true, name: "Privacy" }).first()
  ).toHaveAttribute("aria-current", "page");
});
