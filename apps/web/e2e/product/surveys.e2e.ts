import type { Browser } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  signUpAndLandOnDashboard,
} from "../helpers/auth";

const EDITOR_URL = /\/surveys\/[^/]+\/edit/;
const SURVEY_ID = /\/surveys\/([^/]+)\/edit/;
const RESPONSE_IN_URL = /response=/;
const NPS_KIND = /^NPS/;
const TEXT_KIND = /^Free text/;
const FIRST_QUESTION = "Would you recommend Northwind?";
const SECOND_QUESTION = "What should we fix first?";

/** Somebody outside the workspace, with only the link. */
const answerAsVisitor = async (browser: Browser, url: string) => {
  const visitor = await browser.newContext();
  const page = await visitor.newPage();
  await page.goto(url);
  await expect(page.getByText(FIRST_QUESTION)).toBeVisible({ timeout: 45_000 });
  await page.getByRole("button", { exact: true, name: "9" }).click();
  const answer = page.getByRole("textbox");
  await expect(page.getByText(SECOND_QUESTION)).toBeVisible();
  await answer.fill("The export button");
  await page.getByRole("button", { exact: true, name: "Send answers" }).click();
  await expect(page.getByText("Thank you")).toBeVisible();
  await visitor.close();
};

test("builds a survey, publishes it, and reads what a visitor answered", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);
  await signUpAndLandOnDashboard(page, makeTestUser("surveys"));
  const slug = await createOrganization(page, makeOrgName("Survey Org"));
  await page.goto(`/dashboard/${slug}/surveys`);

  await test.step("a blank survey opens in the editor", async () => {
    await page.getByRole("button", { name: "Blank survey" }).click();
    await expect(page).toHaveURL(EDITOR_URL, { timeout: 60_000 });
    await expect(
      page.getByRole("heading", { name: "Add a question" })
    ).toBeVisible({ timeout: 45_000 });
    await expect(page.getByRole("button", { name: "Publish" })).toBeDisabled();
  });

  await test.step("two questions are written with the keyboard", async () => {
    await page.getByRole("button", { name: NPS_KIND }).press("Enter");
    const question = page.getByLabel("Question", { exact: true });
    await expect(question).toBeFocused();
    await question.fill(FIRST_QUESTION);
    await page
      .getByRole("button", { exact: true, name: "Add a question" })
      .click();
    await page.getByRole("button", { name: TEXT_KIND }).press("Enter");
    await expect(question).not.toHaveValue(FIRST_QUESTION);
    await question.fill(SECOND_QUESTION);
    await question.blur();
    await expect(
      page
        .getByRole("navigation", { name: "Steps" })
        .getByRole("button", { name: `Step 2 ${SECOND_QUESTION}` })
    ).toBeVisible();
  });

  await test.step("a step moves up and back with the keyboard", async () => {
    const steps = page.getByRole("navigation", { name: "Steps" });
    await steps
      .getByRole("button", { name: `Step 2 ${SECOND_QUESTION}` })
      .press("Alt+ArrowUp");
    const moved = steps.getByRole("button", {
      name: `Step 1 ${SECOND_QUESTION}`,
    });
    await expect(moved).toBeVisible();
    await moved.press("Alt+ArrowDown");
    await expect(
      steps.getByRole("button", { name: `Step 1 ${FIRST_QUESTION}` })
    ).toBeVisible();
  });

  await test.step("it goes live, with a link of its own", async () => {
    await page.getByRole("button", { exact: true, name: "Publish" }).click();
    await expect(
      page.getByRole("button", { exact: true, name: "Publish" })
    ).toBeHidden();
    await page.getByRole("button", { exact: true, name: "Share" }).click();
    const share = page.getByRole("dialog", { name: "Share this survey" });
    await share.getByRole("switch", { name: "Send a link" }).click();
    await expect(
      share.getByRole("button", { name: "Copy link" })
    ).toBeVisible();
    await page.keyboard.press("Escape");
  });

  const surveyId = SURVEY_ID.exec(page.url())?.[1] ?? "";
  await test.step("a visitor answers it", () =>
    answerAsVisitor(browser, `/s/${surveyId}`));

  await test.step("the results show the answer under its question", async () => {
    await page.goto(`/dashboard/${slug}/surveys/${surveyId}`);
    await expect(page.getByText("The export button")).toBeVisible({
      timeout: 45_000,
    });
    await expect(
      page.getByRole("heading", { name: FIRST_QUESTION })
    ).toBeVisible();
  });

  await test.step("the whole response opens with a link of its own", async () => {
    await page.goto(`/dashboard/${slug}/surveys/${surveyId}/responses`);
    await page
      .getByRole("list", { name: "Responses" })
      .getByRole("link")
      .first()
      .click();
    await expect(page).toHaveURL(RESPONSE_IN_URL);
    await expect(page.getByText("The export button").last()).toBeVisible();
  });
});
