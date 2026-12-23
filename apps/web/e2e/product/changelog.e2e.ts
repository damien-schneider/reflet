import { expect, test } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  signUpAndLandOnDashboard,
} from "../helpers/auth";
import { declineCookies } from "../helpers/cookies";

const FIRST_RENDER = { timeout: 30_000 };
const EDIT_URL = /\/changelog\/[^/]+\/edit$/;
const SAVED = /^Saved/;

test("a release is written, saved, published and taken offline", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await declineCookies(page);
  await signUpAndLandOnDashboard(page, makeTestUser("changelog"));
  const slug = await createOrganization(page, makeOrgName("Changelog"));

  await page.goto(`/dashboard/${slug}/changelog/new`);
  const title = page.getByRole("textbox", { name: "Release title" });
  await expect(title).toBeVisible(FIRST_RENDER);
  await title.click();
  await page.keyboard.type("Exports for everyone");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Every list has an export now.");

  // Fast typing after Enter lands in the text, not in the title.
  await expect(title).toHaveText("Exports for everyone");

  // The draft gets an address of its own as soon as it exists.
  await expect(page).toHaveURL(EDIT_URL, FIRST_RENDER);
  await expect(page.getByText(SAVED).first()).toBeVisible(FIRST_RENDER);
  await page.reload();
  await expect(title).toHaveText("Exports for everyone", FIRST_RENDER);

  // One choice schedules it, and Undo makes it a draft again.
  await page.getByRole("button", { name: /^Publishes: When you/ }).click();
  await page.getByRole("menuitem", { name: "Tomorrow at 9:00 am" }).click();
  await expect(
    page.getByRole("button", { name: "Cancel the schedule" })
  ).toBeVisible(FIRST_RENDER);
  await page.getByRole("button", { name: "Undo" }).click();

  // A free workspace is told before it publishes that no email leaves.
  await expect(page.getByText("Nobody gets an email.")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "See plans" }).first()
  ).toBeVisible();
  await page.getByRole("button", { name: "Publish now", exact: true }).click();
  const takeOffline = page.getByRole("button", { name: "Take it offline" });
  await expect(takeOffline).toBeVisible(FIRST_RENDER);

  await page.goto(`/dashboard/${slug}/changelog`);
  const published = page.getByRole("list", { name: "Published" });
  await expect(
    published.getByRole("link", { name: "Exports for everyone" })
  ).toBeVisible(FIRST_RENDER);

  await published.getByRole("link", { name: "Exports for everyone" }).click();
  await takeOffline.click(FIRST_RENDER);
  await expect(
    page.getByRole("button", { name: "Publish now", exact: true })
  ).toBeVisible(FIRST_RENDER);
});

test("the old tabs of the changelog open the pages they became", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await signUpAndLandOnDashboard(page, makeTestUser("changelog-tabs"));
  const slug = await createOrganization(page, makeOrgName("Changelog tabs"));

  await page.goto(`/dashboard/${slug}/changelog?tab=settings`);
  await expect(page).toHaveURL(`/dashboard/${slug}/changelog/settings`);
  await expect(
    page.getByRole("heading", { name: "Changelog settings" })
  ).toBeVisible(FIRST_RENDER);

  await page.goto(`/dashboard/${slug}/changelog?tab=widget`);
  await expect(page).toHaveURL(`/dashboard/${slug}/changelog/embed`);
  await expect(
    page.getByRole("heading", { name: "Changelog in your app" })
  ).toBeVisible(FIRST_RENDER);
});
