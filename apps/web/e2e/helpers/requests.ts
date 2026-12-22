import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  signUpAndLandOnDashboard,
} from "./auth";

/** A new account with an empty workspace, on All requests. */
export async function openEmptyWorkspace(
  page: Page,
  name: string
): Promise<string> {
  await page.addInitScript(() =>
    localStorage.setItem("cookie-consent", "rejected")
  );
  await signUpAndLandOnDashboard(page, makeTestUser("requests"));
  const slug = await createOrganization(page, makeOrgName(name));
  await expect(
    page.getByRole("heading", { level: 1, name: "All requests" })
  ).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("No requests yet")).toBeVisible({
    timeout: 30_000,
  });
  return slug;
}

/** N, a few words, Enter. */
export async function addRequest(page: Page, title: string): Promise<void> {
  await page.keyboard.press("n");
  const field = page.getByRole("textbox", { name: "What do people need?" });
  await field.fill(title);
  await field.press("Enter");
  await expect(page.getByRole("dialog", { name: "New request" })).toBeHidden({
    timeout: 15_000,
  });
  await expect(page.getByRole("link", { name: title })).toBeVisible({
    timeout: 15_000,
  });
}
