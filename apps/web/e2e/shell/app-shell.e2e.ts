import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  signUpAndLandOnDashboard,
} from "../helpers/auth";
import { declineCookies } from "../helpers/cookies";

const GENERAL_URL = /\/project\/general$/;
const WORKSPACES_URL = /\/dashboard\/workspaces$/;

/** The scroll position of the page inside the frame. */
const scrollTop = (page: Page) =>
  page
    .locator('main [data-slot="viewport"]')
    .first()
    .evaluate((viewport) => viewport.scrollTop);

test("one frame around every page, and the way back is where you left it", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ height: 620, width: 1440 });
  await declineCookies(page);
  await signUpAndLandOnDashboard(page, makeTestUser("app-shell"));
  const slug = await createOrganization(page, makeOrgName("App shell"));

  const rail = page.getByRole("navigation", { exact: true, name: "Sections" });
  await expect(rail.first()).toBeVisible();
  await rail.first().evaluate((node) => {
    node.dataset.sameFrame = "yes";
  });
  for (const name of ["Inbox", "Roadmap", "Changelog", "Feedback"]) {
    const link = page.getByRole("link", { exact: true, name });
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "page", {
      timeout: 15_000,
    });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight)
    ).toBeLessThanOrEqual(620);
  }
  await expect(page.locator("[data-same-frame]")).toBeVisible();

  await page.setViewportSize({ height: 400, width: 1440 });
  await page.goto(`/dashboard/${slug}/project/general`);
  await expect(
    page.getByRole("button", { name: "Save changes" })
  ).toBeVisible();
  await page.mouse.move(800, 200);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => scrollTop(page)).toBeGreaterThan(100);
  const left = await scrollTop(page);
  await page.keyboard.press("g");
  await page.keyboard.press("c");
  await expect(page).toHaveURL(new RegExp(`/dashboard/${slug}/changelog$`));
  await expect.poll(() => scrollTop(page)).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL(GENERAL_URL);
  await expect.poll(() => scrollTop(page)).toBe(left);
});

test("on a phone, search opens from the menu and is ready to type in", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ height: 780, width: 390 });
  await declineCookies(page);
  await signUpAndLandOnDashboard(page, makeTestUser("phone-menu"));
  await createOrganization(page, makeOrgName("Phone menu"));

  await page.getByRole("button", { exact: true, name: "Menu" }).click();
  await page.getByRole("button", { exact: true, name: "Search" }).click();
  const field = page.getByRole("combobox", { name: /Search requests, people/ });
  await expect(field).toBeFocused();
  await page.keyboard.type("roadmap");
  await expect(field).toHaveValue("roadmap");
});

test("a workspace that is not yours says so and offers a way out", async ({
  page,
}) => {
  await signUpAndLandOnDashboard(page, makeTestUser("no-access"));
  await expect(
    page.getByRole("heading", { name: "Welcome to Reflet" })
  ).toBeVisible({ timeout: 15_000 });
  await page.goto("/dashboard/nobody-has-this-one");
  await expect(
    page.getByRole("heading", { name: "You can’t open this workspace" })
  ).toBeVisible({ timeout: 30_000 });
  await page.getByRole("link", { name: "Your workspaces" }).click();
  await expect(page).toHaveURL(WORKSPACES_URL, { timeout: 15_000 });
  await expect(
    page.getByRole("heading", { name: "Welcome to Reflet" })
  ).toBeVisible();
});
