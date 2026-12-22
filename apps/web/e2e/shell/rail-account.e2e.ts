import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  openUserMenu,
  signUpAndLandOnDashboard,
} from "../helpers/auth";

const DARK_THEME = /dark/;
const PICTURE_URL = "https://example.com/rail-picture.svg";
const PICTURE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="steelblue"/></svg>';

const setUpProfile = async (page: Page) => {
  await signUpAndLandOnDashboard(page, makeTestUser("rail-profile"));
  await page.getByRole("button", { exact: true, name: "Decline" }).click();
  await createOrganization(page, makeOrgName("Profile"));
  await openUserMenu(page);
  await page.getByRole("menuitem", { name: "Account settings" }).click();
  await page
    .getByRole("textbox", { exact: true, name: "Name" })
    .fill("Jane Doe");
  await page
    .getByRole("textbox", { exact: true, name: "Picture" })
    .fill(PICTURE_URL);
  await page.getByRole("button", { exact: true, name: "Save changes" }).click();
};

test("the account at the foot of the rail shows who is signed in", async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000);
  await page.route(PICTURE_URL, (route) =>
    route.fulfill({ body: PICTURE, contentType: "image/svg+xml" })
  );
  await setUpProfile(page);

  const account = page.getByRole("button", { name: "Account: Jane Doe" });
  await expect(account.locator("img")).toHaveAttribute("src", PICTURE_URL, {
    timeout: 15_000,
  });

  await account.press("Enter");
  await page.getByRole("menuitem", { name: "Theme" }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(DARK_THEME);
  await page.screenshot({
    animations: "disabled",
    path: testInfo.outputPath("account-menu-dark.png"),
  });
  await page.keyboard.press("Escape");

  await page.unroute(PICTURE_URL);
  await page.route(PICTURE_URL, (route) => route.fulfill({ status: 404 }));
  await page.reload();
  await expect(account.getByText("JD", { exact: true })).toBeVisible();
});

test("sign out sits last and ends the session", async ({ page }) => {
  await signUpAndLandOnDashboard(page, makeTestUser("rail-sign-out"));
  await page.getByRole("button", { exact: true, name: "Decline" }).click();
  await openUserMenu(page);
  const items = page.getByRole("menu").getByRole("menuitem");
  await expect(items.last()).toHaveText("Sign out");
  await page.keyboard.press("End");
  await expect(items.last()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/", { timeout: 15_000 });
});
