import type { Locator, Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { hideDevBadge } from "./dev-badge";

export const AUTH_INITIAL_HEADING = "Sign in or create an account";
export const AUTH_SIGNUP_HEADING = "Create your account";
export const AUTH_SIGNIN_HEADING = "Welcome back";
export const DASHBOARD_REGEX = /\/dashboard/;
const ACCOUNT_BUTTON_NAME = /^Account:/;
const WORKSPACE_BUTTON_NAME = /^Workspace:/;
export const SETUP_REGEX = /\/dashboard\/[^/]+\/start$/;

export interface TestUser {
  email: string;
  name: string;
  password: string;
}

export function makeTestUser(prefix: string): TestUser {
  return {
    email: `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`,
    name: "Robin Test",
    password: "password123",
  };
}

/** Step one of the form. The heading says which step two it led to. */
export async function continueWithEmail(
  page: Page,
  email: string,
  heading: string
) {
  await page.getByTestId("email-input").fill(email);
  await page.getByRole("button", { exact: true, name: "Continue" }).click();
  await expect(page.locator("h1")).toContainText(heading, { timeout: 10_000 });
}

/** Step two for somebody new, on a page or in a dialog. */
export async function fillNewAccount(form: Locator | Page, user: TestUser) {
  await form.getByTestId("name-input").fill(user.name);
  await form.getByTestId("password-input").fill(user.password);
  await form.getByTestId("confirm-password-input").fill(user.password);
  await form.getByRole("button", { name: "Create account" }).click();
}

export async function signUpNewUser(page: Page, user: TestUser) {
  await continueWithEmail(page, user.email, AUTH_SIGNUP_HEADING);
  await fillNewAccount(page, user);
}

export async function signInUser(page: Page, user: TestUser) {
  await continueWithEmail(page, user.email, AUTH_SIGNIN_HEADING);

  await page.getByTestId("password-input").fill(user.password);
  await page.getByRole("button", { exact: true, name: "Sign in" }).click();
}

// sign-up sometimes lands back on the auth form instead of an active session
export async function signUpAndLandOnDashboard(page: Page, user: TestUser) {
  await hideDevBadge(page);
  await page.goto("/dashboard");
  await page.waitForLoadState("domcontentloaded", { timeout: 10_000 });
  await page.waitForSelector("h1", { state: "visible", timeout: 10_000 });

  await signUpNewUser(page, user);
  await page.waitForURL(DASHBOARD_REGEX, { timeout: 15_000 });
  await page.waitForLoadState("networkidle");

  const isBackOnAuthForm = await page
    .locator("h1")
    .filter({ hasText: AUTH_INITIAL_HEADING })
    .isVisible()
    .catch(() => false);

  if (isBackOnAuthForm) {
    await signInUser(page, user);
    await page.waitForURL(DASHBOARD_REGEX, { timeout: 15_000 });
    await page.waitForLoadState("networkidle");
  }
}

export async function createOrganization(page: Page, name: string) {
  await expect(
    page.getByRole("heading", { name: "Welcome to Reflet" })
  ).toBeVisible({ timeout: 15_000 });

  await page
    .getByRole("main")
    .getByLabel("Name of your product or team")
    .fill(name);
  await page.getByRole("button", { name: "Create workspace" }).click();

  // A new workspace opens on its setup, with one question over it.
  await page.waitForURL(SETUP_REGEX, { timeout: 15_000 });
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByRole("dialog")).toBeHidden({ timeout: 15_000 });

  const slug = new URL(page.url()).pathname.split("/")[2];
  if (!slug) {
    throw new Error(`Could not read org slug from ${page.url()}`);
  }
  await page.goto(`/dashboard/${slug}`);
  return slug;
}

export async function openUserMenu(page: Page) {
  await page.getByRole("button", { name: ACCOUNT_BUTTON_NAME }).click();
}

export async function openWorkspaceMenu(page: Page) {
  await page.getByRole("button", { name: WORKSPACE_BUTTON_NAME }).click();
}

export function makeOrgName(prefix: string): string {
  return `${prefix} ${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}
