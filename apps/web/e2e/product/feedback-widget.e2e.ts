import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import {
  createOrganization,
  makeOrgName,
  makeTestUser,
  signUpAndLandOnDashboard,
} from "../helpers/auth";

const SITE_URL_PATTERN = /^NEXT_PUBLIC_CONVEX_SITE_URL=(.+)$/m;
const PUBLIC_KEY_PATTERN = /fb_pub_/;
const PUBLIC_KEY_VALUE_PATTERN = /fb_pub_\S+/;
const QUOTES_PATTERN = /^["']|["']$/g;
const PRIVATE_PATTERN = /workspace is private/;

const ONE_PIXEL_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

/** Your own settings first, the way Next.js reads them. */
function envFile(): string {
  const candidates = ["", "apps/web"].flatMap((folder) =>
    [".env.local", ".env"].map((name) => join(process.cwd(), folder, name))
  );
  const found = candidates.find((path) => existsSync(path));
  if (!found) {
    throw new Error(`No .env found in ${candidates.join(" or ")}`);
  }
  return found;
}

function convexSiteUrl(): string {
  const env = readFileSync(envFile(), "utf8");
  const value = env.match(SITE_URL_PATTERN)?.[1];
  if (!value) {
    throw new Error(
      "NEXT_PUBLIC_CONVEX_SITE_URL missing from the .env of apps/web"
    );
  }
  return value.trim().replace(QUOTES_PATTERN, "");
}

function screenshotBlob(): Blob {
  return new Blob([Buffer.from(ONE_PIXEL_PNG, "base64")], {
    type: "image/png",
  });
}

function widgetContext(url: string) {
  return {
    browser: "Chrome 141",
    consoleEvents: [
      {
        level: "error" as const,
        message: "TypeError: cannot read 'total' of undefined",
        timestamp: Date.now(),
      },
    ],
    device: "desktop",
    language: "en-US",
    metadata: { plan: "pro" },
    os: "macOS",
    pageTitle: "Billing — Acme",
    screen: { height: 1080, width: 1920 },
    sdkVersion: "0.2.0",
    selections: [
      {
        componentStack: ["InvoiceRow", "BillingPage"],
        html: '<button id="pay-now" type="button">Pay now</button>',
        label: "button#pay-now",
        rect: { height: 40, width: 120, x: 320, y: 240 },
        selector: "#pay-now",
        sourceLocation: "src/billing/invoice-row.tsx:20:20",
      },
    ],
    timezone: "Europe/Paris",
    url,
    userAgent: "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/141",
    viewport: { devicePixelRatio: 2, height: 800, width: 1280 },
  };
}

async function submitLikeTheWidget(
  publicKey: string,
  title: string,
  url: string
): Promise<string> {
  const { Reflet } = await import("reflet-sdk");
  const client = new Reflet({ baseUrl: convexSiteUrl(), publicKey });

  const { feedbackId } = await client.create({
    context: widgetContext(url),
    description: `[Bug] ${title}\n\nClicking Pay now does nothing.`,
    title,
  });

  const blob = screenshotBlob();
  const { uploadUrl } = await client.getScreenshotUploadUrl();
  const upload = await fetch(uploadUrl, {
    body: blob,
    headers: { "Content-Type": "image/png" },
    method: "POST",
  });
  if (!upload.ok) {
    throw new Error(`Screenshot upload failed (${upload.status})`);
  }
  const { storageId } = await upload.json();

  await client.saveScreenshot({
    annotations: [
      {
        color: "#ef4444",
        height: 60,
        type: "rectangle",
        width: 120,
        x: 40,
        y: 30,
      },
    ],
    feedbackId,
    filename: "screenshot.png",
    height: 1,
    mimeType: "image/png",
    pageUrl: url,
    size: blob.size,
    storageId,
    width: 1,
  });

  return feedbackId;
}

/** The key in the command people paste in their terminal. */
async function readPublicKey(page: Page): Promise<string> {
  const command = page.locator("code").filter({ hasText: PUBLIC_KEY_PATTERN });
  await expect(command).toContainText("reflet-cli init", { timeout: 30_000 });
  const publicKey = (await command.innerText()).match(
    PUBLIC_KEY_VALUE_PATTERN
  )?.[0];
  if (!publicKey) {
    throw new Error("No public key in the install command");
  }
  return publicKey;
}

test("the install page turns live with the first report, and opens it", async ({
  page,
}) => {
  test.setTimeout(150_000);
  await signUpAndLandOnDashboard(page, makeTestUser("widget"));
  const slug = await createOrganization(page, makeOrgName("Widget Org"));

  await page.goto(`/dashboard/${slug}/in-app`);
  await expect(
    page.getByRole("heading", { level: 1, name: "In your app" })
  ).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Copy prompt" })).toBeVisible();
  await expect(
    page.getByText("Waiting for the first report from your app")
  ).toBeVisible();
  const publicKey = await readPublicKey(page);

  const title = `Pay now does nothing ${Date.now()}`;
  await submitLikeTheWidget(
    publicKey,
    title,
    "https://acme.example.com/billing?invoice=1042"
  );

  // Nobody reloads the page: it hears about the report by itself.
  await expect(
    page.getByText("First report received from acme.example.com")
  ).toBeVisible({ timeout: 30_000 });
  await page.getByRole("link", { name: "Open the report" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: title })
  ).toBeVisible({ timeout: 30_000 });
  const report = page.getByRole("region", { name: "What the widget sent" });
  await expect(report.getByText("acme.example.com/billing")).toBeVisible();
  await expect(
    report.getByRole("button", { name: "Open screenshot.png" })
  ).toBeVisible({ timeout: 30_000 });

  const { Reflet } = await import("reflet-sdk");
  const reader = new Reflet({ baseUrl: convexSiteUrl(), publicKey });
  await expect(reader.list()).rejects.toThrow(PRIVATE_PATTERN);
});

test("the public API answers cross-origin preflight for the widget", async () => {
  const response = await fetch(`${convexSiteUrl()}/api/v1/feedback/create`, {
    headers: {
      "Access-Control-Request-Headers": "content-type,x-reflet-key",
      "Access-Control-Request-Method": "POST",
      Origin: "https://acme.example.com",
    },
    method: "OPTIONS",
  });

  expect(response.status).toBe(204);
  expect(response.headers.get("access-control-allow-origin")).toBe("*");
});
