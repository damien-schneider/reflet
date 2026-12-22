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

async function failQuery(page: Page, udfPath: string) {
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
            ...(modification.udfPath === udfPath && {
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
  await failQuery(page, query);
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
