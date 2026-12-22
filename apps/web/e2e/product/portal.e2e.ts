import type { Browser, Locator, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { makeTestUser, openWorkspaceMenu } from "../helpers/auth";
import { declineCookies } from "../helpers/cookies";
import { addRequest, openEmptyWorkspace } from "../helpers/requests";

const SLOW = { timeout: 30_000 };
const EXPORT = "Export the board to a spreadsheet";
const DARK = "Dark theme for the reports";
const NEW_IDEA = "Remind me the day before a deadline";
const VOTE_FOR_EXPORT = new RegExp(`ote for ${EXPORT}`);
const VOTED_FOR_EXPORT = new RegExp(`${EXPORT}, 2 votes$`);
const IDEA_URL = /\/feedback\/[a-z0-9]+$/;
const PRIVATE_NAME = /Secret Kitchen/;
const PHONE = { height: 844, width: 390 };

const ideas = (page: Page) => page.getByRole("region", { name: "Ideas" });

const openMadePublic = async (
  page: Page,
  name: string,
  requests: readonly string[] = []
): Promise<string> => {
  const slug = await openEmptyWorkspace(page, name);
  for (const title of requests) {
    await addRequest(page, title);
  }
  await openWorkspaceMenu(page);
  await page.getByRole("menuitem", { name: "Make the page public" }).click();
  await expect(
    page.getByText("Everyone can see the public page")
  ).toBeVisible();
  return slug;
};

/** Somebody who only knows the address. */
const newVisitor = async (browser: Browser): Promise<Page> => {
  const context = await browser.newContext();
  await declineCookies(context);
  return await context.newPage();
};

/** The page behind the dialog stays where it is. */
const joinInDialog = async (dialog: Locator): Promise<void> => {
  const { email, password } = makeTestUser("portal-visitor");
  await dialog.getByTestId("email-input").fill(email);
  await dialog.getByRole("button", { exact: true, name: "Continue" }).click();
  await dialog.getByTestId("password-input").fill(password);
  await dialog.getByTestId("confirm-password-input").fill(password);
  await dialog.getByRole("button", { name: "Create account" }).click();
};

const scrollsSideways = (page: Page): Promise<boolean> =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

test("a visitor finds an idea, votes after signing in, and joins the talk", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const slug = await openMadePublic(page, "Portal ideas", [EXPORT, DARK]);
  const visitor = await newVisitor(browser);
  await visitor.goto(`/${slug}`);

  await test.step("typing an idea turns up the one that is there", async () => {
    await expect(
      ideas(visitor).getByRole("link", { name: EXPORT })
    ).toBeVisible(SLOW);
    const field = visitor.getByRole("textbox", { name: "Your idea" });
    await field.fill("Spreadsheet of the board");
    const similar = visitor.getByRole("region", { name: "Ideas like yours" });
    await expect(similar.getByRole("link", { name: EXPORT })).toBeVisible();
    await field.fill("");
    await expect(similar).toBeHidden();
  });

  await test.step("the vote counts as soon as they are signed in", async () => {
    await ideas(visitor).getByRole("button", { name: VOTE_FOR_EXPORT }).click();
    const dialog = visitor
      .getByRole("dialog")
      .filter({ hasText: "Sign in to vote." });
    await expect(
      dialog.getByText("Your vote counts as soon as you’re in.")
    ).toBeVisible();
    await joinInDialog(dialog);
    await expect(visitor.getByText("Your vote is in")).toBeVisible(SLOW);
    await expect(dialog).toBeHidden();
    await expect(visitor).toHaveURL(`/${slug}`);
    await expect(
      ideas(visitor).getByRole("button", { name: VOTED_FOR_EXPORT })
    ).toHaveAttribute("aria-pressed", "true");
  });

  await test.step("a comment lands under the idea", async () => {
    await ideas(visitor).getByRole("link", { name: EXPORT }).click();
    await expect(visitor).toHaveURL(IDEA_URL, SLOW);
    await expect(
      visitor.getByRole("heading", { level: 1, name: EXPORT })
    ).toBeVisible(SLOW);
    await visitor
      .getByRole("textbox", { name: "Comment" })
      .fill("One file per project, please.");
    await visitor.keyboard.press("Control+Enter");
    await expect(
      visitor
        .getByRole("article")
        .filter({ hasText: "One file per project, please." })
    ).toBeVisible(SLOW);
  });

  await visitor.context().close();
});

test("an idea from a visitor needs no account, on a phone too", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const slug = await openMadePublic(page, "Portal posting");
  const visitor = await newVisitor(browser);
  await visitor.setViewportSize(PHONE);
  await visitor.goto(`/${slug}`);

  const field = visitor.getByRole("textbox", { name: "Your idea" });
  await field.fill(NEW_IDEA);
  await field.press("Enter");
  await expect(
    visitor.getByRole("textbox", { name: "Details, optional" })
  ).toBeFocused();
  await visitor.keyboard.type("I plan my week on Sunday.");
  await visitor.getByRole("button", { name: "Post idea" }).click();
  await expect(visitor.getByText("Your idea is on the board.")).toBeVisible(
    SLOW
  );
  await expect(field).toHaveValue("");
  await expect(
    ideas(visitor).getByRole("link", { name: NEW_IDEA })
  ).toBeVisible();
  expect(await scrollsSideways(visitor)).toBe(false);

  await page.goto(`/dashboard/${slug}`);
  await expect(page.getByRole("link", { name: NEW_IDEA })).toBeVisible(SLOW);
  await visitor.context().close();
});

test("the menu leads to every page, also by keyboard", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  const slug = await openMadePublic(page, "Portal pages");
  const visitor = await newVisitor(browser);
  await visitor.goto(`/${slug}`);
  await visitor.keyboard.press("Tab");
  await expect(
    visitor.getByRole("link", { name: "Skip to the page" })
  ).toBeFocused();

  const pages = [
    ["Roadmap", `/${slug}/roadmap`],
    ["Changelog", `/${slug}/changelog`],
  ] as const;
  for (const [name, path] of pages) {
    await visitor
      .getByRole("navigation")
      .getByRole("link", { exact: true, name })
      .click();
    await expect(visitor).toHaveURL(path, SLOW);
    await expect(
      visitor.getByRole("navigation").getByRole("link", { exact: true, name })
    ).toHaveAttribute("aria-current", "page");
    await expect(visitor.getByRole("heading", { level: 1 })).toHaveCount(1);
  }

  await visitor.setViewportSize(PHONE);
  await visitor.getByRole("button", { name: "Menu" }).click();
  await visitor
    .getByRole("dialog")
    .getByRole("link", { exact: true, name: "Feedback" })
    .click();
  await expect(visitor).toHaveURL(`/${slug}`, SLOW);
  await visitor.context().close();
});

test("a private portal says nothing about itself and lets its people in", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const slug = await openEmptyWorkspace(page, "Secret Kitchen");
  const visitor = await newVisitor(browser);
  const response = await visitor.goto(`/${slug}/roadmap`);
  expect(await response?.text()).not.toContain("Secret Kitchen");
  await expect(
    visitor.getByRole("heading", { name: "Workspace not found" })
  ).toBeVisible(SLOW);
  await expect(visitor).not.toHaveTitle(PRIVATE_NAME);
  await visitor.getByRole("button", { name: "Sign in" }).click();
  await expect(visitor.getByRole("dialog")).toBeVisible();
  await visitor.context().close();

  await page.goto(`/${slug}/roadmap`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Product plans" })
  ).toBeVisible(SLOW);
});
