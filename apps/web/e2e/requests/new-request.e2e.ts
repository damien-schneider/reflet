import { expect, test } from "@playwright/test";
import { addRequest, openEmptyWorkspace } from "../helpers/requests";

const CUSTOMER = "ada@halcyon.example";
const EXPORT = "Export reports to a spreadsheet";
const DARK = "Dark theme for reports";

test("a new request keeps its words and can be for a customer", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openEmptyWorkspace(page, "New request");
  await page
    .getByRole("button", { name: "Add one you heard this week" })
    .click();
  const dialog = page.getByRole("dialog", { name: "New request" });
  const title = dialog.getByRole("textbox", { name: "What do people need?" });
  await expect(title).toBeFocused();

  await test.step("it says what is missing", async () => {
    await dialog.getByRole("button", { name: "Add request" }).click();
    await expect(dialog.getByRole("alert")).toHaveText(
      "Say in a few words what people need."
    );
  });

  await test.step("closing it loses nothing", async () => {
    await title.fill(DARK);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page
      .getByRole("button", { exact: true, name: "New request" })
      .click();
    await expect(title).toHaveValue(DARK);
  });

  await test.step("somebody new is one email away", async () => {
    await dialog.getByRole("button", { name: "For a customer" }).click();
    await page
      .getByRole("combobox", { name: "Find a customer" })
      .fill(CUSTOMER);
    await page.getByRole("option", { name: `Add ${CUSTOMER}` }).click();
    await expect(
      dialog.getByRole("button", { name: `For ${CUSTOMER}` })
    ).toBeVisible();
  });

  await title.press("Enter");
  await expect(dialog).toBeHidden({ timeout: 15_000 });
  await page.getByRole("link", { name: DARK }).click();
  await expect(page.getByRole("heading", { level: 1, name: DARK })).toBeVisible(
    { timeout: 15_000 }
  );
  await expect(page.getByText(`for ${CUSTOMER}`).first()).toBeVisible();
});

test("a new request shows what people asked for before", async ({ page }) => {
  test.setTimeout(120_000);
  await openEmptyWorkspace(page, "Similar request");
  await addRequest(page, EXPORT);
  await page.keyboard.press("n");
  await page
    .getByRole("textbox", { name: "What do people need?" })
    .fill("Spreadsheet of all reports");
  const similar = page.getByRole("region", { name: "Similar requests" });
  await expect(similar.getByRole("link", { name: EXPORT })).toBeVisible();
});
