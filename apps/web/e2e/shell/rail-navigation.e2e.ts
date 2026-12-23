import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  signUpAndLandOnDashboard,
} from "../helpers/auth";
import { declineCookies } from "../helpers/cookies";

const SECTIONS = [
  { name: "Inbox", path: "/inbox" },
  { name: "Feedback", path: "" },
  { name: "Surveys", path: "/surveys" },
  { name: "Roadmap", path: "/roadmap" },
  { name: "Changelog", path: "/changelog" },
  { name: "Status", path: "/status" },
  { name: "Developers", path: "/in-app" },
  { name: "Settings", path: "/project/general" },
];
const SETTINGS_LINK = /^Settings/;
const ON_THE_BAR = ["Inbox", "Feedback", "Roadmap", "Changelog"];

const openWorkspace = async (page: Page) => {
  await declineCookies(page);
  await signUpAndLandOnDashboard(page, makeTestUser("sidebar-nav"));
  return createOrganization(page, makeOrgName("Sidebar"));
};

const expectNoSidewaysScroll = async (page: Page) =>
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    )
  ).toBe(false);

for (const viewport of [
  { height: 1000, width: 1440 },
  { height: 640, width: 1024 },
]) {
  test(`the rail at ${viewport.width}px`, async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    const slug = await openWorkspace(page);

    for (const { name, path } of SECTIONS) {
      const link = page.getByRole("link", { exact: true, name });
      await expect(link).toHaveAttribute("href", `/dashboard/${slug}${path}`);
      await link.scrollIntoViewIfNeeded();
      const bounds = await link.boundingBox();
      expect(bounds?.width).toBe(36);
      expect(bounds?.height).toBe(36);
    }
    await expect(
      page.getByRole("link", { exact: true, name: "Feedback" })
    ).toHaveAttribute("aria-current", "page");

    await page.getByRole("link", { exact: true, name: "Roadmap" }).hover();
    const tip = page.getByRole("tooltip");
    await expect(tip).toContainText("Roadmap");
    await expect(tip).toContainText("G R");
    await page.screenshot({
      animations: "disabled",
      path: testInfo.outputPath("rail.png"),
    });
    await expectNoSidewaysScroll(page);
  });
}

test("G and a letter goes to a section, ? lists every key", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const slug = await openWorkspace(page);
  await expect(
    page.getByRole("link", { exact: true, name: "Inbox" })
  ).toBeVisible();

  await page.keyboard.press("g");
  await page.keyboard.press("r");
  await expect(page).toHaveURL(new RegExp(`/dashboard/${slug}/roadmap$`));
  await page.keyboard.press("g");
  await page.keyboard.press("i");
  await expect(page).toHaveURL(new RegExp(`/dashboard/${slug}/inbox$`));

  await page.keyboard.press("Shift+?");
  const sheet = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  await expect(sheet.getByRole("heading", { name: "Go to" })).toBeVisible();
  await expect(sheet.getByText("Changelog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();

  await page.keyboard.press("g");
  await page.keyboard.press("f");
  await expect(page).toHaveURL(new RegExp(`/dashboard/${slug}$`));
});

for (const width of [390, 320]) {
  test(`the bar and the menu of a phone at ${width}px`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ height: 740, width });
    if (width === 320) {
      await page.emulateMedia({ reducedMotion: "reduce" });
    }
    const slug = await openWorkspace(page);
    const bar = page.getByRole("navigation", { exact: true, name: "Sections" });
    for (const name of ON_THE_BAR) {
      const link = bar.getByRole("link", { name });
      await expect(link).toBeInViewport();
      const bounds = await link.boundingBox();
      expect(bounds?.height).toBeGreaterThanOrEqual(44);
    }

    const menu = bar.getByRole("button", { name: "Menu" });
    await menu.click();
    const sheet = page.getByRole("dialog", { exact: true, name: "Navigation" });
    for (const { name } of SECTIONS) {
      const link = sheet.getByRole("link", { name: new RegExp(`^${name}`) });
      await link.scrollIntoViewIfNeeded();
      await expect(link).toBeInViewport();
    }
    await page.screenshot({
      animations: "disabled",
      path: testInfo.outputPath("phone-menu.png"),
    });
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(menu).toBeFocused();

    await menu.click();
    await sheet.getByRole("link", { name: SETTINGS_LINK }).click();
    await expect(page).toHaveURL(
      new RegExp(`/dashboard/${slug}/project/general$`)
    );
    await expect(sheet).toBeHidden();
    await expectNoSidewaysScroll(page);
  });
}
