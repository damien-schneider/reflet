import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

const SECTIONS = [
  "Every request comes full circle.",
  "Every report arrives ready to fix.",
  "Your coding agent takes it from there.",
  "Ship it. Tell the people who asked.",
  "Put feedback inside your app.",
  "Great products. Down-to-earth pricing.",
  "Common questions",
  "They’re already asking.",
];
const YEARLY_NOTE = /€150 billed yearly/;

async function openHome(page: Page) {
  await page.addInitScript(() =>
    localStorage.setItem("cookie-consent", "rejected")
  );
  await page.goto("/");
}

test("the page tells its story in order, under one headline", async ({
  page,
}) => {
  await openHome(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "A thousand users. One place to listen."
  );
  const titles = await page
    .locator("section")
    .getByRole("heading", { level: 2 })
    .allTextContents();
  expect(titles.map((title) => title.replaceAll(/\s+/g, " ").trim())).toEqual(
    SECTIONS
  );
});

test("search engines get the visible questions and the real price", async ({
  page,
}) => {
  await openHome(page);
  const data = (
    await page.locator('script[type="application/ld+json"]').allTextContents()
  ).join(" ");
  expect(data).toContain('"priceCurrency":"EUR"');
  const questions = await page.locator("#questions dt").allTextContents();
  expect(questions.length).toBeGreaterThanOrEqual(4);
  for (const question of questions) {
    expect(data).toContain(question);
  }
  const words = `${data} ${await page.locator("main").innerText()}`;
  expect(words.toLowerCase()).not.toContain("open source");
});

test("pointing at another element changes the report", async ({ page }) => {
  await openHome(page);
  const report = page.locator("#features");
  await expect(report.getByText("The Export button")).toBeVisible();
  const other = report.getByRole("button", { name: "The month picker" });
  await other.click();
  await expect(other).toHaveAttribute("aria-pressed", "true");
  await expect(report.getByText("The month picker")).toBeVisible();
  await expect(report.getByText("The Export button")).toBeHidden();
});

test("the agent’s run writes itself, and again on request", async ({
  page,
}) => {
  await openHome(page);
  const agent = page.locator("#agent");
  await agent.scrollIntoViewIfNeeded();
  const lastLine = agent.getByRole("listitem").last();
  await expect(lastLine).toHaveCSS("opacity", "1", { timeout: 15_000 });
  await agent.getByRole("button", { name: "Run again" }).click();
  await expect(lastLine).toHaveAttribute("data-shown", "false");
  await expect(lastLine).toHaveCSS("opacity", "1", { timeout: 15_000 });
});

test("publishing tells everyone who asked", async ({ page }) => {
  await openHome(page);
  const tell = page.locator("#tell");
  await expect(tell.getByText("Waits until you publish")).toHaveCount(2);
  await tell.getByRole("button", { name: "Publish v2.14" }).click();
  await expect(tell.getByText("Emailed at 11:20")).toBeVisible();
  await expect(tell.getByText("Waits until you publish")).toHaveCount(0);
  await tell.getByRole("button", { name: "Back to the draft" }).click();
  await expect(tell.getByText("Waits until you publish")).toHaveCount(2);
});

test("the code follows the stack and who is reporting", async ({ page }) => {
  await openHome(page);
  const developers = page.locator("#developers");
  await expect(developers.getByText("signUser", { exact: false })).toHaveCount(
    2
  );
  await developers.getByRole("button", { name: "Nobody" }).click();
  await expect(developers.getByText("No server code")).toBeVisible();
  await developers.getByRole("button", { name: "Any other site" }).click();
  await expect(
    developers.getByText("window.Reflet", { exact: false })
  ).toBeVisible();
  await developers.getByRole("button", { name: "Named" }).click();
  await expect(
    developers.getByText("Sofia Klein", { exact: false })
  ).toBeVisible();
});

test("both prices are the ones that are billed", async ({ page }) => {
  await openHome(page);
  const pricing = page.getByTestId("marketing-pricing");
  await expect(pricing.getByTestId("free-price")).toContainText("€0");
  await expect(pricing.getByTestId("pro-price")).toContainText("€12.50");
  await expect(pricing.getByText(YEARLY_NOTE)).toBeVisible();
  await pricing.getByRole("switch", { name: "Pay yearly" }).click();
  await expect(pricing.getByTestId("pro-price")).toContainText("€15");
});
