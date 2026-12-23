import { expect, test } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  signUpAndLandOnDashboard,
} from "../helpers/auth";

const MONITOR_IN_URL = /monitor=/;
const NOT_CHECKED = /Not checked/;
const PUBLISH = /^Publish/;

test("adds a monitor after testing it, then reports and resolves an incident", async ({
  page,
}) => {
  test.setTimeout(150_000);
  await signUpAndLandOnDashboard(page, makeTestUser("status"));
  const slug = await createOrganization(page, makeOrgName("Status Org"));
  await page.goto(`/dashboard/${slug}/status`);
  await expect(
    page.getByRole("heading", { exact: true, level: 1, name: "Status" })
  ).toBeVisible({ timeout: 45_000 });

  await test.step("an address that doesn’t answer is explained, not saved", async () => {
    await page.getByLabel("Address to check").fill("nothing-here.example.com");
    await page
      .getByRole("button", { exact: true, name: "Add monitor" })
      .click();
    await expect(page.getByRole("button", { name: "Add anyway" })).toBeVisible({
      timeout: 30_000,
    });
  });

  await test.step("one that answers is saved with a name from its address", async () => {
    await page.getByLabel("Address to check").fill("example.com");
    await page
      .getByRole("button", { exact: true, name: "Add monitor" })
      .click();
    await expect(
      page.getByRole("button", { exact: true, name: "example.com" })
    ).toBeVisible({ timeout: 30_000 });
  });

  await test.step("one stop per strip, and arrows read a day", async () => {
    const strip = page.getByRole("slider", {
      name: "Uptime by day, example.com",
    });
    await strip.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(strip).toHaveAttribute("aria-valuetext", NOT_CHECKED);
    await page.keyboard.press("Escape");
  });

  await test.step("the monitor opens with a link of its own", async () => {
    await page
      .getByRole("button", { exact: true, name: "example.com" })
      .click();
    const sheet = page.getByRole("dialog", { name: "example.com" });
    await expect(sheet).toBeVisible();
    await expect(page).toHaveURL(MONITOR_IN_URL);
    await sheet.getByLabel("Name").fill("Front page");
    await sheet.getByLabel("Name").press("Enter");
    await expect(
      page.getByRole("dialog", { name: "Front page" })
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).not.toHaveURL(MONITOR_IN_URL);
  });

  await test.step("an incident is published, then resolved", async () => {
    await page.getByRole("button", { name: "Report incident" }).click();
    const dialog = page.getByRole("dialog", { name: "Report an incident" });
    await dialog.getByLabel("What is wrong").fill("Reports are slow");
    await dialog.getByLabel("What people should know").fill("We are on it.");
    await dialog.getByRole("button", { name: PUBLISH }).click();
    await expect(
      page.getByRole("heading", { name: "Happening now" })
    ).toBeVisible();

    await page.getByRole("button", { exact: true, name: "Resolved" }).click();
    await page.getByRole("button", { name: "Post and resolve" }).click();
    await expect(
      page.getByRole("heading", { name: "Happening now" })
    ).toBeHidden();
  });

  await test.step("it stays in the list of all incidents", async () => {
    await page.getByRole("link", { name: "All incidents" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "All incidents" })
    ).toBeVisible({ timeout: 45_000 });
    await expect(page.getByText("Reports are slow")).toBeVisible();
  });
});
