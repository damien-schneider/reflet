import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { z } from "zod";
import {
  makeTestUser,
  openUserMenu,
  signUpAndLandOnDashboard,
} from "../helpers/auth";
import { declineCookies } from "../helpers/cookies";

const REPORT_MESSAGE = "The GitHub sync button needs a loading indicator.";

/** Help with Reflet itself lives in the account menu. */
async function openReporter(page: Page) {
  await openUserMenu(page);
  await page.getByRole("menuitem", { name: "Give feedback to Reflet" }).click();
}

test("the dashboard opens Reflet feedback with a screenshot and resumes the draft", async ({
  page,
}, testInfo) => {
  await declineCookies(page);
  const user = makeTestUser("reflet-dogfood");
  await signUpAndLandOnDashboard(page, user);
  await expect(
    page.getByRole("heading", { name: "Welcome to Reflet" })
  ).toBeVisible({ timeout: 15_000 });
  await openReporter(page);
  await expect(page.locator(".screenshot-preview")).toBeVisible({
    timeout: 20_000,
  });
  const message = page.getByRole("textbox", {
    name: "What would you like to share?",
  });
  await message.fill(REPORT_MESSAGE);
  await page.screenshot({
    animations: "disabled",
    path: testInfo.outputPath("reflet-feedback.png"),
  });
  await page.getByRole("button", { name: "Minimize feedback" }).click();
  await expect(message).not.toBeVisible();
  await expect(page.locator(".launcher")).toHaveCount(0);
  await openReporter(page);
  await expect(message).toHaveValue(REPORT_MESSAGE);
  await expect(page.locator(".screenshot-preview")).toBeVisible();
  await expectFailedReport(page, user.email);
});

async function expectFailedReport(page: Page, email: string) {
  await page.route("**/api/v1/feedback/create", (route) =>
    route.fulfill({
      body: JSON.stringify({ error: "Feedback service unavailable" }),
      contentType: "application/json",
      status: 503,
    })
  );
  const pendingRequest = page.waitForRequest("**/api/v1/feedback/create");
  await page
    .getByRole("button", { exact: true, name: "Send feedback" })
    .click();
  const request = await pendingRequest;
  expect(request.headers().authorization).toBe(
    "Bearer fb_pub_suvdslc95ykmpl5uhfbqfszq"
  );
  const token = request.headers()["x-user-token"]?.split(".")[1];
  if (!token) {
    throw new Error("Reporter identity missing");
  }
  const identity = z
    .object({ email: z.string() })
    .parse(JSON.parse(Buffer.from(token, "base64url").toString()));
  expect(identity.email).toBe(email);
  const report = z
    .object({ context: z.object({ url: z.string() }) })
    .parse(JSON.parse(request.postData() ?? "null"));
  expect(report.context.url).toBe(page.url());
  await expect(
    page.getByText("Your feedback did not go through")
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "What would you like to share?" })
  ).toHaveValue(REPORT_MESSAGE);
}
