import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  AUTH_INITIAL_HEADING,
  AUTH_SIGNUP_HEADING,
  continueWithEmail,
  makeTestUser,
} from "../helpers/auth";

const TYPED_ADDRESS = /^password-rules-/;
const MISMATCH = "Passwords do not match";

const openCreateStep = async (page: Page) => {
  await page.goto("/auth/sign-in");
  await expect(page.locator("h1")).toContainText(AUTH_INITIAL_HEADING, {
    timeout: 20_000,
  });
  await continueWithEmail(
    page,
    makeTestUser("password-rules").email,
    AUTH_SIGNUP_HEADING
  );
};

const fillPasswords = async (page: Page, password: string, again: string) => {
  await page.getByTestId("password-input").fill(password);
  await page.getByTestId("confirm-password-input").fill(again);
};

test.describe("Sign-in form", () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  test("asks for a real address before it goes on", async ({ page }) => {
    await page.goto("/auth/sign-in");
    await page.getByTestId("email-input").fill("not-an-address");
    await page.getByTestId("submit-button").click();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();
    await expect(page.locator("h1")).toContainText(AUTH_INITIAL_HEADING);
  });

  test("goes back to the address with “Not you?”", async ({ page }) => {
    await openCreateStep(page);
    await expect(page.getByTestId("name-input")).toBeFocused();
    await page.getByRole("button", { name: "Not you?" }).click();
    await expect(page.locator("h1")).toContainText(AUTH_INITIAL_HEADING);
    await expect(page.getByTestId("email-input")).toBeFocused();
    await expect(page.getByTestId("email-input")).toHaveValue(TYPED_ADDRESS);
  });

  test("says why the button is off when the passwords differ", async ({
    page,
  }) => {
    await openCreateStep(page);
    await fillPasswords(page, "password123", "differentpassword");
    await expect(page.getByTestId("confirm-password-error")).toHaveText(
      MISMATCH
    );
    await expect(page.getByTestId("submit-button")).toBeDisabled();
  });

  test("lets matching passwords through", async ({ page }) => {
    await openCreateStep(page);
    await fillPasswords(page, "password123", "password123");
    await expect(page.getByText(MISMATCH)).toBeHidden();
    await expect(page.getByTestId("submit-button")).toBeEnabled();
  });

  test("checks again when the first password changes", async ({ page }) => {
    await openCreateStep(page);
    await fillPasswords(page, "password123", "password123");
    await page.getByTestId("password-input").fill("newpassword456");
    await expect(page.getByText(MISMATCH)).toBeVisible();
    await expect(page.getByTestId("submit-button")).toBeDisabled();
  });

  test("asks for 8 characters", async ({ page }) => {
    await openCreateStep(page);
    await fillPasswords(page, "short", "short");
    await page.getByTestId("submit-button").click();
    await expect(page.getByTestId("password-error")).toHaveText(
      "Use at least 8 characters"
    );
  });
});
