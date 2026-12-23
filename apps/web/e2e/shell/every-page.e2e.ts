import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  openWorkspaceMenu,
  signUpAndLandOnDashboard,
} from "../helpers/auth";

const DASHBOARD_ROUTES = [
  "",
  "/feedback/review",
  "/feedback/duplicates",
  "/inbox",
  "/surveys",
  "/roadmap",
  "/changelog",
  "/changelog/email-analytics",
  "/status",
  "/in-app",
  "/project/api-keys",
  "/project/agents",
  "/project/github",
  "/project/webhooks",
  "/project/ai-sources",
  "/project/general",
  "/project/portal",
  "/project/widgets",
  "/project/members",
  "/project/domains",
  "/project/support-email",
  "/project/billing",
  "/trash",
  "/start",
];
const PERSONAL_ROUTES = [
  "/dashboard/account",
  "/dashboard/account?tab=notifications",
  "/dashboard/workspaces",
  "/pending-invitations",
];
const NEW_TAB = /opens in a new tab/;
const PUBLIC_ROUTES = ["", "/changelog", "/roadmap", "/status"];

const collectMissing = (page: Page) => {
  const missing: string[] = [];
  page.on("response", (response) => {
    if (response.status() === 404) {
      missing.push(response.url());
    }
  });
  return missing;
};

const expectPage = async (page: Page, route: string) => {
  await page.goto(route);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByRole("alert").getByText("Try again")).toBeHidden();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    ),
    `${route} scrolls sideways`
  ).toBe(false);
};

test("every page of a workspace opens inside the frame", async ({ page }) => {
  test.setTimeout(300_000);
  const missing = collectMissing(page);
  await signUpAndLandOnDashboard(page, makeTestUser("full-navigation"));
  const slug = await createOrganization(page, makeOrgName("Every page"));

  for (const route of DASHBOARD_ROUTES) {
    await expectPage(page, `/dashboard/${slug}${route}`);
    await expect(
      page.getByRole("link", { exact: true, name: "Feedback" })
    ).toBeVisible({ timeout: 30_000 });
  }
  for (const route of PERSONAL_ROUTES) {
    await expectPage(page, route);
  }
  expect(missing.filter((url) => url.includes("/dashboard/"))).toEqual([]);
});

test("the public page of a workspace opens from its menu", async ({ page }) => {
  test.setTimeout(120_000);
  const missing = collectMissing(page);
  await signUpAndLandOnDashboard(page, makeTestUser("full-public"));
  const slug = await createOrganization(page, makeOrgName("Public page"));

  await openWorkspaceMenu(page);
  await page.getByRole("menuitem", { name: "Make the page public" }).click();
  await openWorkspaceMenu(page);
  await expect(page.getByRole("menuitem", { name: NEW_TAB })).toHaveAttribute(
    "href",
    new RegExp(slug)
  );
  for (const route of PUBLIC_ROUTES) {
    await expectPage(page, `/${slug}${route}`);
  }
  expect(missing.filter((url) => url.includes(slug))).toEqual([]);
});
