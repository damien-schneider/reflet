import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { addRequest, openEmptyWorkspace } from "../helpers/requests";

const SHORTCUTS = "Add keyboard shortcuts for moving around";
const EXPORT = "Export requests to a spreadsheet";
const PLANNED = /^Planned/;
const RESTORE = /^Restore/;
const SEARCHED = /q=spreadsheet/;
const DECISION = "Yes. It ships with the next release.";

const rowOf = (page: Page, title: string) =>
  page
    .getByRole("listitem")
    .filter({ has: page.getByRole("link", { name: title }) });

test("a request goes from the list to an answer and back to its row", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const slug = await openEmptyWorkspace(page, "Request flow");
  await addRequest(page, SHORTCUTS);

  await test.step("the whole row opens it", async () => {
    const bounds = await rowOf(page, SHORTCUTS).boundingBox();
    if (!bounds) {
      throw new Error("The row has no visible bounds");
    }
    await rowOf(page, SHORTCUTS).click({
      position: { x: bounds.width / 2, y: bounds.height - 6 },
    });
    await expect(page).toHaveURL(new RegExp(`/dashboard/${slug}/feedback/`), {
      timeout: 15_000,
    });
    await expect(
      page.getByRole("heading", { level: 1, name: SHORTCUTS })
    ).toBeVisible({ timeout: 15_000 });
  });

  const answer = page.getByRole("complementary", { name: "Our answer" });
  await test.step("the team writes down what it decided", async () => {
    await answer
      .getByRole("button", { name: "Write down what you decided" })
      .click();
    await answer
      .getByRole("textbox", { name: "What we decided" })
      .fill(DECISION);
    await page.keyboard.press("Control+Enter");
    await expect(
      answer.getByRole("button", { name: "Edit what we decided" })
    ).toBeFocused();
    await expect(answer.getByText(DECISION)).toBeVisible();
  });

  await test.step("a stage move can be taken back", async () => {
    await page.keyboard.press("s");
    await page.getByRole("option", { name: PLANNED }).click();
    await expect(
      answer.getByRole("button", { name: "Stage: Planned" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(
      answer.getByRole("button", { name: "Stage: Planned" })
    ).toBeHidden();
    await page.keyboard.press("s");
    await page.getByRole("option", { name: PLANNED }).click();
    await expect(
      answer.getByRole("button", { name: "Stage: Planned" })
    ).toBeVisible();
  });

  await test.step("a note stays with the team", async () => {
    await page.getByRole("button", { exact: true, name: "Note" }).click();
    await page.getByRole("textbox", { name: "Team note" }).fill("Ask design");
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(
      page.getByRole("article").getByText("Ask design")
    ).toBeVisible();
  });

  await test.step("the way back leads to the same row", async () => {
    await page.getByRole("link", { name: "Back to all requests" }).click();
    const planned = page.getByRole("list", { name: "Planned and in progress" });
    await expect(planned.getByRole("link", { name: SHORTCUTS })).toBeFocused();
  });
});

test("the list works without a mouse", async ({ page }) => {
  test.setTimeout(120_000);
  await openEmptyWorkspace(page, "Request keys");
  await addRequest(page, SHORTCUTS);
  await addRequest(page, EXPORT);
  const link = (title: string) => page.getByRole("link", { name: title });

  await page.keyboard.press("j");
  await expect(link(SHORTCUTS).or(link(EXPORT)).first()).toBeFocused();
  await page.keyboard.press("x");
  const selected = page.getByRole("region", { name: "Selected requests" });
  await expect(selected.getByText("1 selected")).toBeVisible();
  await page.keyboard.press("j");
  await page.keyboard.press("x");
  await expect(selected.getByText("2 selected")).toBeVisible();

  await selected.getByRole("button", { exact: true, name: "Stage" }).click();
  await page.getByRole("option", { name: PLANNED }).click();
  await expect(page.getByText("2 requests moved to Planned")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(selected).toBeHidden();

  await page.keyboard.press("/");
  await page.keyboard.type("spreadsheet");
  await expect(link(SHORTCUTS)).toBeHidden();
  await expect(link(EXPORT)).toBeVisible();
  await expect(page).toHaveURL(SEARCHED);
  await page.reload();
  await expect(link(EXPORT)).toBeVisible({ timeout: 30_000 });
  await expect(link(SHORTCUTS)).toBeHidden();
});

test("a deleted request comes back from the toast or from the trash", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const slug = await openEmptyWorkspace(page, "Request trash");
  await addRequest(page, EXPORT);
  const link = page.getByRole("link", { name: EXPORT });

  const undo = page.getByRole("button", { name: "Undo" });
  const moveToTrash = async () => {
    await rowOf(page, EXPORT).click({ button: "right" });
    await page.getByRole("menuitem", { name: "Move to the trash" }).click();
    await expect(link).toBeHidden();
    // The row goes at once. The toast says it is saved.
    await expect(undo).toBeVisible();
  };
  await moveToTrash();
  await undo.click();
  await expect(link).toBeVisible();
  await expect(undo).toBeHidden();

  await moveToTrash();
  await page.goto(`/dashboard/${slug}/trash`);
  await page
    .getByRole("list", { name: "Deleted requests" })
    .getByRole("button", { name: RESTORE })
    .click({ timeout: 30_000 });
  await expect(page.getByText("The trash is empty")).toBeVisible();
  await page.goto(`/dashboard/${slug}`);
  await expect(link).toBeVisible({ timeout: 30_000 });
});
