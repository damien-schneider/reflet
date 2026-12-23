import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  signUpAndLandOnDashboard,
} from "../helpers/auth";
import { declineCookies } from "../helpers/cookies";

const SLOW = { timeout: 30_000 };
const SEATS_TAKEN = /seats of the free plan are taken/;

/** Opens a page of the workspace and waits for its title. */
async function openPage(page: Page, path: string, title: string) {
  await page.goto(path);
  await expect(
    page.getByRole("heading", { level: 1, name: title })
  ).toBeVisible(SLOW);
}

async function renameWorkspace(page: Page, base: string) {
  await openPage(page, `${base}/project/general`, "General");
  const name = page.getByRole("textbox", { exact: true, name: "Name" });
  const save = page.getByRole("button", { name: "Save changes" });
  await expect(name).not.toHaveValue("", SLOW);
  await expect(save).toBeDisabled();
  await name.fill("Northwind");
  await save.click();
  await expect(page.getByRole("status").getByText("Saved")).toBeVisible(SLOW);
  await expect(
    page.getByRole("button", { name: "Workspace: Northwind" })
  ).toBeVisible(SLOW);
}

async function changePortalHeader(page: Page, base: string) {
  await openPage(page, `${base}/project/portal`, "Portal appearance");
  const header = page.getByRole("textbox", { name: "Header" });
  await expect(header).toHaveValue("What could we improve?", SLOW);
  await header.fill("Tell us what is missing");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").getByText("Saved")).toBeVisible(SLOW);
  await page.reload();
  await expect(header).toHaveValue("Tell us what is missing", SLOW);
}

async function createKey(page: Page, base: string) {
  await openPage(page, `${base}/project/api-keys`, "Keys");
  await page.getByRole("button", { name: "New key" }).first().click(SLOW);
  const dialog = page.getByRole("dialog", { name: "New key" });
  await dialog.getByRole("textbox", { name: "Name" }).fill("Production");
  await dialog
    .getByRole("textbox", { name: "Allowed domains" })
    .fill("https://app.northwind.example/start");
  await dialog.getByRole("button", { name: "Add to allowed domains" }).click();
  await dialog.getByRole("button", { name: "Create key" }).click();

  const secret = page.getByRole("region", {
    name: "Save the secret key for Production now",
  });
  await expect(secret.getByText("fb_sec_")).toBeVisible(SLOW);
  await secret.getByRole("button", { name: "I saved it" }).click();
  await expect(secret).toBeHidden();

  const active = page.getByRole("switch", { name: "Production is active" });
  await active.click();
  await expect(active).not.toBeChecked(SLOW);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(active).toBeChecked(SLOW);
}

async function inviteTwo(page: Page, base: string) {
  await openPage(page, `${base}/project/members`, "Members");
  const field = page.getByRole("textbox", { name: "Invite people" });
  await field.fill("ada@example.com, lin@example.com");
  await page.getByRole("button", { name: "Send invite" }).click(SLOW);
  await expect(page.getByText("ada@example.com").first()).toBeVisible(SLOW);
  await expect(page.getByText("lin@example.com").first()).toBeVisible(SLOW);
  // The free plan has three seats, and an open invite takes one.
  await expect(page.getByText(SEATS_TAKEN)).toBeVisible(SLOW);
}

test("an owner sets up a workspace from its settings", async ({ page }) => {
  test.setTimeout(240_000);
  await declineCookies(page);
  await signUpAndLandOnDashboard(page, makeTestUser("settings"));
  const slug = await createOrganization(page, makeOrgName("Settings"));
  const base = `/dashboard/${slug}`;

  await renameWorkspace(page, base);
  await changePortalHeader(page, base);
  await createKey(page, base);
  await inviteTwo(page, base);
});

test("what you typed waits for you when you leave before saving", async ({
  page,
}) => {
  test.setTimeout(150_000);
  await declineCookies(page);
  await signUpAndLandOnDashboard(page, makeTestUser("settings-draft"));
  const slug = await createOrganization(page, makeOrgName("Draft"));

  await openPage(page, `/dashboard/${slug}/project/general`, "General");
  const name = page.getByRole("textbox", { exact: true, name: "Name" });
  await expect(name).not.toHaveValue("", SLOW);
  await name.fill("Half typed");
  await page.getByRole("link", { exact: true, name: "Roadmap" }).click();
  await page.getByRole("button", { name: "Go back" }).click(SLOW);
  await expect(name).toHaveValue("Half typed", SLOW);
  await expect(
    page.getByRole("button", { name: "Save changes" })
  ).toBeEnabled();
});

test("the keyboard sees where it is, and the page itself wears no ring", async ({
  page,
}) => {
  test.setTimeout(150_000);
  await declineCookies(page);
  await signUpAndLandOnDashboard(page, makeTestUser("keyboard"));
  const slug = await createOrganization(page, makeOrgName("Keyboard"));
  await openPage(page, `/dashboard/${slug}/project/api-keys`, "Keys");
  await page.locator("[data-slot=skip-link]").press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await expect(page.locator("main")).toHaveCSS("outline-style", "none");

  const button = page.getByRole("button", { name: "New key" }).first();
  await expect(async () => {
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused({ timeout: 100 });
  }).toPass(SLOW);
  await expect(button).toHaveCSS("outline-style", "solid");
  await expect(button).not.toHaveCSS("outline-width", "0px");
});
