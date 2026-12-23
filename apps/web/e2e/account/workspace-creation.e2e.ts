import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  makeOrgName,
  makeTestUser,
  openWorkspaceMenu,
  SETUP_REGEX,
  signUpAndLandOnDashboard,
} from "../helpers/auth";
import { stubLiveService } from "../helpers/live-service";

const NAME_FIELD = "Name of your product or team";
const REQUEST = "Export the report as a spreadsheet";

const nameWorkspace = async (page: Page, name: string) => {
  await expect(
    page.getByRole("heading", { name: "Welcome to Reflet" })
  ).toBeVisible({ timeout: 15_000 });
  await page.getByLabel(NAME_FIELD).fill(name);
  await page.getByRole("button", { name: "Create workspace" }).click();
  await page.waitForURL(SETUP_REGEX, { timeout: 15_000 });
  return new URL(page.url()).pathname.split("/")[2];
};

test("a first visit ends with a real request on the board", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await stubLiveService(page);

  await signUpAndLandOnDashboard(page, makeTestUser("first-visit"));
  const slug = await nameWorkspace(page, makeOrgName("First visit"));

  const question = page.getByRole("dialog");
  await question.getByRole("button", { name: "Skip for now" }).click();
  await expect(question).toBeHidden();

  const main = page.getByRole("main");
  await main.getByRole("textbox").first().fill(REQUEST);
  await page.keyboard.press("Enter");
  await expect(page.getByText(REQUEST).first()).toBeVisible({
    timeout: 15_000,
  });

  await page.reload();
  await expect(
    page.getByRole("link", { exact: true, name: "Getting started" })
  ).toBeVisible();
  await page.getByRole("link", { exact: true, name: "Feedback" }).click();
  await expect(page).toHaveURL(`/dashboard/${slug}`);
  await expect(page.getByText(REQUEST)).toBeVisible();
  expect(errors.filter((text) => !text.includes("ResizeObserver"))).toEqual([]);
});

test("a workspace needs a name, and says what is wrong in the field", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await signUpAndLandOnDashboard(page, makeTestUser("name-first"));
  await page.getByRole("button", { exact: true, name: "Decline" }).click();
  await nameWorkspace(page, makeOrgName("One"));
  await page.getByRole("button", { name: "Skip for now" }).click();

  await openWorkspaceMenu(page);
  await page.getByRole("menuitem", { name: "Create a workspace" }).click();
  const dialog = page.getByRole("dialog", { name: "Create a workspace" });
  const field = dialog.getByLabel(NAME_FIELD);
  await expect(field).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog.getByText("Enter a name first")).toBeVisible();
  await expect(field).toHaveAttribute("aria-invalid", "true");

  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
});
