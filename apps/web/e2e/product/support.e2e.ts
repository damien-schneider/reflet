import type { Browser, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  signUpAndLandOnDashboard,
} from "../helpers/auth";

const SLOW = { timeout: 20_000 };
const FIRST_LINE = "Please call me back.";
const CALL_BACK = "Please call me back";
const INVOICE = "Where is my invoice?";
const SLOW_EXPORT = "The export is slow";

const messageOf = (page: Page, text: string) =>
  page.getByRole("article").filter({ hasText: text });

const rowOf = (page: Page, name: string) =>
  page.getByRole("list").getByRole("link", { name });

async function makePublic(page: Page, slug: string) {
  await page.goto(`/dashboard/${slug}/project/general`);
  // the form follows the saved workspace, so wait for it before editing
  await expect(page.locator("#org-slug")).toHaveValue(slug, SLOW);
  const visibility = page.getByRole("switch", {
    name: "Public portal",
  });
  await visibility.click();
  await expect(visibility).toBeChecked();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").getByText("Saved")).toBeVisible(SLOW);
}

/** A new inbox is closed. Its first screen is where it opens. */
async function acceptMessages(page: Page, slug: string) {
  await page.goto(`/dashboard/${slug}/inbox`);
  await expect(
    page.getByRole("heading", { name: "Your inbox is closed" })
  ).toBeVisible(SLOW);
  await page.getByRole("button", { name: "Accept messages" }).click();
  await expect(
    page.getByRole("heading", { name: "No messages yet" })
  ).toBeVisible(SLOW);
  await expect(
    page.getByRole("switch", { name: "Accept messages from visitors" })
  ).toBeChecked();
}

async function openWorkspaceForMessages(page: Page) {
  await signUpAndLandOnDashboard(page, makeTestUser("support"));
  const slug = await createOrganization(page, makeOrgName("Support Org"));
  await makePublic(page, slug);
  await acceptMessages(page, slug);
  return slug;
}

/** Nobody is asked for a subject: the first sentence is the title. */
interface FirstMessage {
  email: string;
  message: string;
}

async function writeAsGuest(guest: Page, slug: string, first: FirstMessage) {
  await guest.goto(`/${slug}/support`);
  await expect(
    guest.getByRole("heading", { level: 1, name: "How can we help?" })
  ).toBeVisible(SLOW);
  await guest.getByRole("textbox", { name: "Message" }).fill(first.message);
  await guest.getByRole("textbox", { name: "Reply to" }).fill(first.email);
  await guest.getByRole("button", { name: "Send message" }).click();
  await expect(messageOf(guest, first.message)).toBeVisible(SLOW);
}

/** Each guest has their own browser, like somebody on another computer. */
async function newGuest(browser: Browser, slug: string, first: FirstMessage) {
  const context = await browser.newContext();
  const guest = await context.newPage();
  await writeAsGuest(guest, slug, first);
  return guest;
}

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

test.describe("Public support page", () => {
  test("tells the visitor when the organization does not exist", async ({
    page,
  }) => {
    await page.goto("/definitely-not-an-org-slug/support");

    await expect(
      page.getByRole("heading", { name: "Workspace not found" })
    ).toBeVisible({ timeout: 15_000 });
  });

  test("tells the visitor when support is switched off", async ({ page }) => {
    const user = makeTestUser("support-off");
    await signUpAndLandOnDashboard(page, user);
    const slug = await createOrganization(page, makeOrgName("Quiet Org"));

    await page.goto(`/${slug}/support`);

    await expect(
      page.getByRole("heading", { name: "Support unavailable" })
    ).toBeVisible({ timeout: 15_000 });
  });

  test("lets a guest open a conversation and read it back", async ({
    browser,
    page,
  }) => {
    test.setTimeout(120_000);
    const slug = await openWorkspaceForMessages(page);
    const guest = await newGuest(browser, slug, {
      email: "guest@example.com",
      message: "Broken export. My CSV file is empty.",
    });

    await expect(guest.getByRole("textbox", { name: "Reply" })).toBeVisible();
    await expect(
      guest.getByRole("heading", { level: 1, name: "Broken export" })
    ).toBeVisible();

    // A picture travels without a word, and the team sees the real thing.
    await guest.getByLabel("Attach files").setInputFiles({
      buffer: PIXEL,
      mimeType: "image/png",
      name: "rows.png",
    });
    await guest.getByRole("button", { name: "Send reply" }).click();
    await expect(
      guest.getByRole("article").getByRole("img", { name: "rows.png" })
    ).toBeVisible(SLOW);
    await rowOf(page, "Broken export").click();
    await expect(
      page.getByRole("article").getByRole("img", { name: "rows.png" })
    ).toHaveJSProperty("naturalWidth", 1, SLOW);

    await guest.getByRole("link", { name: "All conversations" }).click();
    await expect(
      guest
        .getByRole("list", { name: "Your conversations" })
        .getByRole("link", { name: "Broken export" })
    ).toBeVisible(SLOW);
    await guest.context().close();
  });
});

test.describe("Inbox", () => {
  test("answers a guest, keeps a note for the team, closes and undoes", async ({
    browser,
    page,
  }) => {
    test.setTimeout(180_000);
    const slug = await openWorkspaceForMessages(page);
    const guest = await newGuest(browser, slug, {
      email: "inbox@example.com",
      message: FIRST_LINE,
    });

    // It arrives without a reload, in the group of people who wait.
    const waiting = page.getByRole("region", { name: "Waiting for you" });
    await expect(waiting.getByRole("link", { name: CALL_BACK })).toBeVisible(
      SLOW
    );
    await rowOf(page, CALL_BACK).click();
    await expect(messageOf(page, FIRST_LINE)).toBeVisible(SLOW);

    // The keyboard reaches the note and the reply without the mouse.
    await page.keyboard.press("n");
    const note = page.getByRole("textbox", { name: "Team note" });
    await expect(note).toBeFocused();
    await note.fill("Ask Theo first");
    await note.press("Enter");
    await expect(page.getByText("Ask Theo first")).toBeVisible(SLOW);
    await page.keyboard.press("Escape");
    await page.keyboard.press("r");
    const reply = page.getByRole("textbox", { name: "Reply" });
    await expect(reply).toBeFocused();
    await reply.fill("Calling you in five minutes.");
    await reply.press("Enter");

    await expect(messageOf(guest, "Calling you in five minutes.")).toBeVisible(
      SLOW
    );
    await expect(guest.getByText("Ask Theo first")).toHaveCount(0);

    await page
      .getByRole("button", { exact: true, name: "Close conversation" })
      .click();
    await expect(
      page.getByText("Conversation with inbox@example.com closed")
    ).toBeVisible(SLOW);
    await expect(rowOf(page, CALL_BACK)).toHaveCount(0);
    await page.getByRole("button", { exact: true, name: "Undo" }).click();
    await expect(rowOf(page, CALL_BACK)).toBeVisible(SLOW);
    await guest.context().close();
  });

  test("keeps a draft while you read somebody else", async ({
    browser,
    page,
  }) => {
    test.setTimeout(180_000);
    const slug = await openWorkspaceForMessages(page);
    const first = await newGuest(browser, slug, {
      email: "first@example.com",
      message: INVOICE,
    });
    const second = await newGuest(browser, slug, {
      email: "second@example.com",
      message: `${SLOW_EXPORT}.`,
    });

    await rowOf(page, INVOICE).click();
    await expect(messageOf(page, INVOICE)).toBeVisible(SLOW);
    const reply = page.getByRole("textbox", { name: "Reply" });
    await reply.fill("Let me look");
    await reply.press("Escape");

    // The newest conversation is above, so K goes to it and J comes back.
    await page.keyboard.press("k");
    await expect(messageOf(page, SLOW_EXPORT)).toBeVisible(SLOW);
    await expect(reply).toHaveValue("");
    await page.keyboard.press("j");
    await expect(messageOf(page, INVOICE)).toBeVisible(SLOW);
    await expect(reply).toHaveValue("Let me look");
    await expect(rowOf(page, INVOICE)).toHaveAttribute("aria-current", "true");

    // A reload keeps the conversation and the words.
    await page.reload();
    await expect(messageOf(page, INVOICE)).toBeVisible(SLOW);
    await expect(reply).toHaveValue("Let me look");
    await first.context().close();
    await second.context().close();
  });

  test("keeps you in the conversation that a teammate closes while you type", async ({
    browser,
    page,
  }) => {
    test.setTimeout(180_000);
    const slug = await openWorkspaceForMessages(page);
    const first = await newGuest(browser, slug, {
      email: "first@example.com",
      message: INVOICE,
    });
    const second = await newGuest(browser, slug, {
      email: "second@example.com",
      message: `${SLOW_EXPORT}.`,
    });
    await rowOf(page, INVOICE).click();
    await expect(messageOf(page, INVOICE)).toBeVisible(SLOW);
    const reply = page.getByRole("textbox", { name: "Reply" });
    await reply.click();
    await page.keyboard.type("Tha");

    // Another tab of the same account stands in for the teammate.
    const teammate = await page.context().newPage();
    await teammate.goto(page.url());
    await teammate
      .getByRole("button", { exact: true, name: "Close conversation" })
      .click();
    await expect(
      page.getByText("Reopen this conversation to reply.")
    ).toBeVisible(SLOW);

    // K, U and R would open the other conversation and write to that person.
    await page.keyboard.type("nk you for your patience", { delay: 50 });
    await expect(reply).toBeFocused();
    await expect(reply).toHaveValue("Tha");
    await expect(rowOf(page, INVOICE)).toHaveAttribute("aria-current", "true");
    await first.context().close();
    await second.context().close();
  });
});
