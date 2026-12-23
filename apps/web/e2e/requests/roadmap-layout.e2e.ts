import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  signUpAndLandOnDashboard,
} from "../helpers/auth";

const FIRST_RENDER = { timeout: 30_000 };

const openRoadmap = async (page: Page, prefix: string) => {
  await signUpAndLandOnDashboard(page, makeTestUser(prefix));
  const slug = await createOrganization(page, makeOrgName(prefix));
  // The address of the board before it had a page of its own.
  await page.goto(`/dashboard/${slug}?view=roadmap`);
  await expect(page).toHaveURL(`/dashboard/${slug}/roadmap`, FIRST_RENDER);
  const roadmap = page.getByRole("region", { name: "Roadmap columns" });
  await expect(roadmap).toBeVisible(FIRST_RENDER);
  return roadmap;
};

test("roadmap columns stay side by side and scroll within the board", async ({
  page,
}) => {
  test.slow();
  const roadmap = await openRoadmap(page, "roadmap-layout");

  for (const width of [1280, 390]) {
    await page.setViewportSize({ height: 844, width });
    const columns = roadmap.locator("[data-dragging]");
    await expect(columns.first()).toBeVisible();
    const bounds = await columns.evaluateAll((elements) =>
      elements.map((element) => {
        const { left, right, top } = element.getBoundingClientRect();
        return { left, right, top };
      })
    );

    expect(bounds.length).toBeGreaterThan(1);
    const tops = bounds.map(({ top }) => top);
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1);
    for (const [index, { left }] of bounds.entries()) {
      expect(left).toBeGreaterThanOrEqual(
        bounds[index - 1]?.right ?? Number.NEGATIVE_INFINITY
      );
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);
    await page.screenshot({
      path: test.info().outputPath(`roadmap-${width}.png`),
    });
  }

  const addStage = roadmap.getByRole("button", { name: "Add stage" });
  await addStage.focus();
  await expect(addStage).toBeFocused();
  expect(
    await roadmap.evaluate((element) => element.scrollLeft)
  ).toBeGreaterThan(0);
});

test("the filters keep their words on a tablet", async ({ page }) => {
  test.slow();
  await openRoadmap(page, "roadmap-filters");

  for (const width of [1024, 820, 720]) {
    await page.setViewportSize({ height: 1024, width });
    const filters = [
      page.getByRole("button", { name: "Owner: All owners" }),
      page.getByRole("button", { name: "Milestone: All milestones" }),
      page.getByRole("button", { name: "Seen by: Everyone" }),
    ];
    const tops: number[] = [];
    for (const filter of filters) {
      const { isCut, top } = await filter.evaluate((button) => {
        const words = button.querySelector("span");
        return {
          isCut: words === null || words.scrollWidth > words.clientWidth,
          top: button.getBoundingClientRect().top,
        };
      });
      expect(isCut).toBe(false);
      tops.push(top);
    }
    expect(new Set(tops).size).toBe(1);
  }
});

test("a request is added to the roadmap and moved with the keyboard", async ({
  page,
}) => {
  test.slow();
  const roadmap = await openRoadmap(page, "roadmap-move");
  const cardsIn = (stage: string) =>
    roadmap.getByRole("list", { name: stage, exact: true });
  const card = page.getByRole("link", { name: "Export to CSV" });

  await page.getByRole("button", { name: "Add a request to Planned" }).click();
  await page.keyboard.type("Export to CSV");
  await page.keyboard.press("Enter");
  await expect(cardsIn("Planned").getByRole("article")).toHaveCount(1);
  await page.keyboard.press("Escape");

  await card.focus();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(cardsIn("Planned").getByRole("article")).toHaveCount(0);
  await expect(card).toBeFocused();

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(cardsIn("Planned").getByRole("article")).toHaveCount(1);

  await card.focus();
  await page.keyboard.press("m");
  await page.getByRole("option", { name: "Shipped" }).click();
  await expect(cardsIn("Shipped").getByRole("article")).toHaveCount(1);
});
