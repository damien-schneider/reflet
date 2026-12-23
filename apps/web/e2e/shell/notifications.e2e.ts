import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  signUpAndLandOnDashboard,
} from "../helpers/auth";
import { declineCookies } from "../helpers/cookies";

const NOTIFICATION_SETTINGS_URL = /\/dashboard\/account\?tab=notifications$/;

const setPermission = (page: Page, permission: "default" | "denied") =>
  page.addInitScript((value) => {
    Object.defineProperty(Notification, "permission", { get: () => value });
  }, permission);

const openNotifications = async (page: Page, width: number) => {
  await page.setViewportSize({ height: 800, width });
  await declineCookies(page);
  await signUpAndLandOnDashboard(page, makeTestUser("notification-inbox"));
  await createOrganization(page, makeOrgName("Panel"));
  if (width < 768) {
    await page.getByRole("button", { exact: true, name: "Menu" }).click();
  }
  const trigger = page.getByRole("button", {
    exact: true,
    name: "Notifications",
  });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const panel = page.getByRole("dialog", {
    exact: true,
    name: "Notifications",
  });
  await expect(panel.getByText("No notifications yet")).toBeVisible();
  return { panel, trigger };
};

for (const { theme, width } of [
  { theme: "light", width: 1280 },
  { theme: "dark", width: 1280 },
  { theme: "dark", width: 320 },
]) {
  test(`the notifications panel in ${theme} mode at ${width}px`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(120_000);
    await page.addInitScript((preferredTheme) => {
      localStorage.setItem("theme", preferredTheme);
    }, theme);
    await setPermission(page, "default");
    if (width === 320) {
      await page.emulateMedia({ reducedMotion: "reduce" });
    }
    const { panel, trigger } = await openNotifications(page, width);

    const bounds = await panel.boundingBox();
    expect(bounds?.x).toBeGreaterThanOrEqual(0);
    expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(width);
    await expect(
      panel.getByRole("complementary", { name: "Browser notifications" })
    ).toBeVisible();
    await expect(panel.getByRole("button", { name: "Turn on" })).toBeVisible();
    await panel.screenshot({
      animations: "disabled",
      path: testInfo.outputPath(`notifications-${theme}.png`),
    });

    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Enter");
    await panel
      .getByRole("link", { name: "Notification settings" })
      .press("Enter");
    await expect(page).toHaveURL(NOTIFICATION_SETTINGS_URL);
    await expect(panel).toBeHidden();
    await page.reload();
    await expect(
      page.getByRole("heading", { exact: true, name: "Notifications" })
    ).toBeVisible();
    await expect(page.getByText("Push notifications").first()).toBeVisible();
  });
}

test("a browser that blocks notifications is not asked again", async ({
  page,
}) => {
  await setPermission(page, "denied");
  const { panel } = await openNotifications(page, 1280);
  await expect(panel.getByRole("button", { name: "Turn on" })).toHaveCount(0);
  await expect(
    panel.getByRole("link", { name: "Notification settings" })
  ).toBeVisible();
});
