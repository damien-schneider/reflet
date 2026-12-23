import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { z } from "zod";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  signUpAndLandOnDashboard,
} from "../helpers/auth";

const CONVEX_SOCKET = /\/api\/[^/]+\/sync(?:\?|$)/;
const WORKSPACE_SWITCHER = /^Workspace: /;

const queryMessage = z.looseObject({
  modifications: z
    .array(z.looseObject({ udfPath: z.string().optional() }))
    .optional(),
  type: z.string(),
});

/** Fails them each time, or once each and then lets them through. */
async function failQueries(
  page: Page,
  udfPaths: readonly string[],
  { isOnce = false } = {}
) {
  const failing = new Set(udfPaths);
  const shouldFail = (udfPath = "") =>
    isOnce ? failing.delete(udfPath) : failing.has(udfPath);
  await page.routeWebSocket(CONVEX_SOCKET, (socket) => {
    const backend = socket.connectToServer();
    socket.onMessage((raw) => {
      if (typeof raw !== "string") {
        backend.send(raw);
        return;
      }
      const message = queryMessage.parse(JSON.parse(raw));
      if (message.type !== "ModifyQuerySet") {
        backend.send(raw);
        return;
      }
      backend.send(
        JSON.stringify({
          ...message,
          modifications: message.modifications?.map((modification) => ({
            ...modification,
            ...(shouldFail(modification.udfPath) && {
              udfPath: "test/missing:query",
            }),
          })),
        })
      );
    });
  });
}

async function openFailingInbox(page: Page, query: string) {
  await signUpAndLandOnDashboard(page, makeTestUser("dashboard-error"));
  const slug = await createOrganization(page, makeOrgName("Error recovery"));
  await failQueries(page, [query]);
  await page.goto(`/dashboard/${slug}/inbox`);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "This page didn’t load"
  );
  return slug;
}

test("an inbox that fails keeps the menu and the other pages", async ({
  page,
}) => {
  const slug = await openFailingInbox(page, "support/inbox/summary:get");
  const main = page.getByRole("main");
  await expect(main.getByRole("alert")).toBeVisible();
  await expect(
    page.getByRole("button", { name: WORKSPACE_SWITCHER })
  ).toBeVisible();
  await expect(
    page.getByRole("link", { exact: true, name: "Inbox" })
  ).toBeVisible();
  await page.getByRole("link", { exact: true, name: "Feedback" }).click();
  await expect(page).toHaveURL(`/dashboard/${slug}`);
  await expect(
    main.getByRole("heading", { level: 1, name: "All requests" })
  ).toBeVisible();
  await expect(main.getByRole("alert")).toBeHidden();
});

test("a page that fails keeps its menu on a phone", async ({ page }) => {
  await openFailingInbox(page, "organizations/queries:list");
  const feedback = page.getByRole("link", { exact: true, name: "Feedback" });
  await expect(feedback).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("dashboard-error.png"),
  });

  await page.setViewportSize({ height: 844, width: 390 });
  const bar = page.getByRole("navigation", { exact: true, name: "Sections" });
  await expect(bar.getByRole("link", { name: "Feedback" })).toBeInViewport();
  await expect(bar.getByRole("link", { name: "Settings" })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390
  );
});

test("a count that fails leaves the page alone, a panel says so itself", async ({
  page,
}) => {
  await signUpAndLandOnDashboard(page, makeTestUser("side-errors"));
  const slug = await createOrganization(page, makeOrgName("Side errors"));
  await failQueries(page, [
    "organizations/waiting:get",
    "notifications/queries:getUnreadCount",
    "notifications/queries:list",
    "feedback/auto_tagging:getActiveJob",
  ]);
  await page.goto(`/dashboard/${slug}`);
  const heading = page.getByRole("heading", { level: 1, name: "All requests" });
  await expect(heading).toBeVisible();
  await page.getByRole("button", { name: "Notifications" }).click();
  const panel = page.getByRole("dialog", { name: "Notifications" });
  await expect(panel.getByRole("alert")).toContainText(
    "Your notifications didn’t load."
  );
  await expect(panel.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(heading).toBeVisible();
});

test("trying again brings a page back after one bad answer", async ({
  page,
}) => {
  await signUpAndLandOnDashboard(page, makeTestUser("one-error"));
  const slug = await createOrganization(page, makeOrgName("One error"));
  await failQueries(page, ["feedback/requests:summary"], { isOnce: true });
  await page.goto(`/dashboard/${slug}`);
  const main = page.getByRole("main");
  await expect(main.getByRole("alert")).toContainText("This page didn’t load");
  await main.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("No requests yet")).toBeVisible();
  await expect(main.getByRole("alert")).toBeHidden();
});
