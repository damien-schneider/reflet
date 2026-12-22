import { expect, test } from "@playwright/test";
import { AUTH_INITIAL_HEADING, DASHBOARD_REGEX } from "../helpers/auth";

test.describe("Homepage sign in", () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  test("leads from the navigation to the sign-in form", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("banner")
      .getByRole("link", { exact: true, name: "Sign in" })
      .click();
    await page.waitForURL(DASHBOARD_REGEX, { timeout: 15_000 });
    await expect(page.locator("h1")).toContainText(AUTH_INITIAL_HEADING, {
      timeout: 15_000,
    });
  });
});
