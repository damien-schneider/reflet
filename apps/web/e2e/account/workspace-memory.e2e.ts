import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  openUserMenu,
  openWorkspaceMenu,
  SETUP_REGEX,
  signUpAndLandOnDashboard,
} from "../helpers/auth";
import { declineCookies } from "../helpers/cookies";

const FEEDBACK_RESULT = /^(Feedback|All requests)/;

interface Workspace {
  name: string;
  slug: string;
}

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1440) < 768;

/** On a phone, what the rail holds at its ends sits behind Menu. */
const openPhoneMenu = async (page: Page) => {
  if (!isPhone(page)) {
    return;
  }
  const sheet = page.getByRole("dialog", { exact: true, name: "Navigation" });
  if (!(await sheet.isVisible())) {
    await page.getByRole("button", { exact: true, name: "Menu" }).click();
    await expect(sheet).toBeVisible();
  }
};

const closePhoneMenu = async (page: Page) => {
  if (isPhone(page)) {
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("dialog", { exact: true, name: "Navigation" })
    ).toBeHidden();
  }
};

/** The frame still belongs to the workspace, wherever the page is. */
const expectWorkspace = async (page: Page, { name, slug }: Workspace) => {
  await openPhoneMenu(page);
  await expect(
    page.getByRole("button", { name: `Workspace: ${name}` })
  ).toBeVisible();
  await closePhoneMenu(page);
  await expect(
    page.getByRole("link", { exact: true, name: "Feedback" })
  ).toHaveAttribute("href", `/dashboard/${slug}`);
};

const openAccount = async (page: Page) => {
  await openPhoneMenu(page);
  await openUserMenu(page);
  await page.getByRole("menuitem", { name: "Account settings" }).click();
  await expect(page).toHaveURL("/dashboard/account");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
};

const openWorkspaces = async (page: Page) => {
  await openPhoneMenu(page);
  await openWorkspaceMenu(page);
};

const createAnother = async (page: Page, name: string): Promise<Workspace> => {
  await openWorkspaces(page);
  await page.getByRole("menuitem", { name: "Create a workspace" }).click();
  const dialog = page.getByRole("dialog", { name: "Create a workspace" });
  await dialog.getByLabel("Name of your product or team").fill(name);
  await dialog.getByRole("button", { name: "Create workspace" }).click();
  await page.waitForURL(SETUP_REGEX, { timeout: 15_000 });
  await page.getByRole("button", { name: "Skip for now" }).click();
  const slug = new URL(page.url()).pathname.split("/")[2];
  if (!slug) {
    throw new Error("The new workspace has no address");
  }
  return { name, slug };
};

const searchOffersFeedback = async (page: Page) => {
  await page.keyboard.press("ControlOrMeta+k");
  const search = page.getByRole("dialog", { name: "Search" });
  await page.keyboard.type("feedback");
  await expect(
    search.getByRole("option", { name: FEEDBACK_RESULT }).first()
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(search).toBeHidden();
};

for (const width of [1440, 390]) {
  test(`the workspace stays with you on your account at ${width}px`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ height: 900, width });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await declineCookies(page);
    await signUpAndLandOnDashboard(page, makeTestUser("workspace-context"));
    const name = makeOrgName("First");
    const first = { name, slug: await createOrganization(page, name) };

    await openAccount(page);
    await expectWorkspace(page, first);
    await expect(
      page.getByRole("link", { exact: true, name: "Feedback" })
    ).not.toHaveAttribute("aria-current");
    await page.reload();
    await expectWorkspace(page, first);
    await searchOffersFeedback(page);

    const second = await createAnother(page, makeOrgName("Second"));
    expect(second.slug).not.toBe(first.slug);
    await openAccount(page);
    await expectWorkspace(page, second);
    await page.screenshot({
      animations: "disabled",
      path: testInfo.outputPath("account.png"),
    });

    await openWorkspaces(page);
    await page.getByRole("menuitem", { name: first.name }).click();
    await expect(page).toHaveURL(`/dashboard/${first.slug}`);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(`/dashboard/${first.slug}`);
  });
}
