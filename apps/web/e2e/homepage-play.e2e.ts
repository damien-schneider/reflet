import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

const EXAMPLE_QUESTION = "Can I get this report every Monday?";
const VOTES = /^You and 23 others voted$/;
const TOLD = /You and the 23 who agreed were\s+told/;

async function openHome(page: Page) {
  await page.addInitScript(() =>
    localStorage.setItem("cookie-consent", "rejected")
  );
  await page.goto("/");
}

function hero(page: Page) {
  const stage = page.getByRole("region", { name: "A thousand users." });
  return { dock: stage.getByRole("toolbar", { name: "Try it" }), stage };
}

test("the headline and its actions are in the first HTML", async ({
  request,
}) => {
  const html = await (await request.get("/")).text();
  expect(html).toContain("A thousand users.");
  expect(html).toContain("One place to listen.");
  expect(html).toContain("When it ships, everyone who asked is told.");
  expect(html).toContain('href="#developers"');
});

test("a visitor plays their own question from ask to survey", async ({
  page,
}) => {
  await openHome(page);
  const { dock, stage } = hero(page);
  await expect(stage.getByText(EXAMPLE_QUESTION)).toBeVisible();

  await stage.getByRole("button", { name: "Ask yours" }).click();
  const question = stage.getByRole("textbox", { name: "Your question" });
  await expect(question).toBeFocused();
  await question.fill("Can I export this to Excel?");
  await question.press("Enter");
  await expect(stage.getByText("You · just now")).toBeVisible();
  await expect(dock.getByRole("button", { name: "Ask" })).toBeFocused();

  await dock.getByRole("button", { name: "Vote" }).click();
  await expect(stage.getByText("Can I export this to Excel?")).toBeVisible();
  await expect(stage.getByText(VOTES)).toBeVisible();

  await dock.getByRole("button", { name: "Ship" }).click();
  await expect(stage.getByText("Shipped", { exact: true })).toBeVisible();
  await expect(stage.getByText(TOLD)).toBeVisible();

  await dock.getByRole("button", { name: "Survey" }).click();
  await expect(stage.getByText("Is it what you asked for?")).toBeVisible();
  await stage.getByRole("button", { name: "5 stars" }).click();
  await expect(stage.getByText("with yours")).toBeVisible();
});

test("the dock works with a keyboard and says what happened", async ({
  page,
}) => {
  await openHome(page);
  const { dock, stage } = hero(page);
  const ask = dock.getByRole("button", { name: "Ask" });
  await ask.focus();
  await ask.press("ArrowRight");
  const vote = dock.getByRole("button", { name: "Vote" });
  await expect(vote).toBeFocused();
  await vote.press("Enter");
  await expect(vote).toHaveAttribute("aria-pressed", "true");
  await expect(stage.getByRole("status")).toContainText("24 votes");
  await stage.getByRole("button", { name: "Bring one more" }).press("Enter");
  await expect(stage.getByRole("status")).toContainText("25 votes");
});

test("Escape gives the question back and keeps the focus", async ({ page }) => {
  await openHome(page);
  const { stage } = hero(page);
  await stage.getByRole("button", { name: "Ask yours" }).click();
  await page.keyboard.press("Escape");
  await expect(stage.getByText(EXAMPLE_QUESTION)).toBeVisible();
  await expect(stage.getByRole("button", { name: "Ask yours" })).toBeFocused();
});

test("the story goes on by itself until it is paused", async ({ page }) => {
  await openHome(page);
  const { dock } = hero(page);
  const vote = dock.getByRole("button", { name: "Vote" });
  await expect(vote).toHaveAttribute("aria-pressed", "true", {
    timeout: 15_000,
  });
  await dock.getByRole("button", { name: "Pause the animation" }).click();
  await page.waitForTimeout(7500);
  await expect(vote).toHaveAttribute("aria-pressed", "true");
  await expect(
    dock.getByRole("button", { name: "Play the animation" })
  ).toBeVisible();
});

test("reduced motion stands still, without hydration errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openHome(page);
  const { dock, stage } = hero(page);
  await expect(stage.locator("canvas")).toBeVisible();
  await expect(
    dock.getByRole("button", { name: "Pause the animation" })
  ).toBeHidden();
  await page.waitForTimeout(7500);
  await expect(dock.getByRole("button", { name: "Ask" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await dock.getByRole("button", { name: "Ship" }).click();
  await expect(stage.getByText("Shipped", { exact: true })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(
    dock.getByRole("button", { name: "Pause the animation" })
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("without JavaScript there is still a crowd and every section", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator('image[href="/api/og/crowd"]')).toBeVisible();
  await expect(page.getByRole("toolbar", { name: "Try it" })).toBeHidden();
  for (const name of [
    "Every request comes full circle.",
    "Your coding agent takes it from there.",
    "Merged at 10:31.",
    "Common questions",
  ]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }
  await context.close();
});

/** Phones and laptops with the browser's own bars taken off. */
const WINDOWS = [
  { height: 640, width: 320 },
  { height: 664, width: 390 },
  { height: 650, width: 1366 },
  { height: 800, width: 1024 },
  { height: 900, width: 1440 },
];

for (const viewport of WINDOWS) {
  test(`nothing in the hero is cut or covered at ${viewport.width} by ${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await openHome(page);
    const dock = await page
      .getByRole("toolbar", { name: "Try it" })
      .boundingBox();
    const card = await page.locator("[data-crowd=card]").boundingBox();
    const copy = await page.locator("[data-crowd=copy]").boundingBox();
    expect(dock?.x).toBeGreaterThanOrEqual(8);
    expect((dock?.x ?? 0) + (dock?.width ?? 0)).toBeLessThanOrEqual(
      viewport.width - 8
    );
    expect((copy?.y ?? 0) + (copy?.height ?? 0)).toBeLessThan(card?.y ?? 0);
    expect((card?.y ?? 0) + (card?.height ?? 0)).toBeLessThan(dock?.y ?? 0);
  });
}
