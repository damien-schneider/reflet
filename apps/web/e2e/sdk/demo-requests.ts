import type { Page } from "@playwright/test";

/** What the widget sends to the demo route, which says yes and keeps nothing. */
export function recordDemoRequests(page: Page) {
  const sent: { created: unknown[]; saved: unknown[]; uploads: number } = {
    created: [],
    saved: [],
    uploads: 0,
  };
  page.on("request", (request) => {
    const url = request.url();
    if (!url.includes("/api/sdk-demo/") || request.method() !== "POST") {
      return;
    }
    if (url.endsWith("/feedback/create")) {
      sent.created.push(request.postDataJSON());
    } else if (url.endsWith("/screenshot/save")) {
      sent.saved.push(request.postDataJSON());
    } else if (url.endsWith("/upload")) {
      sent.uploads++;
    }
  });
  return sent;
}

/** Sends the report and answers the question about an email with "no". */
export async function sendWithoutEmail(page: Page) {
  await page
    .getByRole("button", { exact: true, name: "Send feedback" })
    .click();
  await page
    .getByRole("button", { exact: true, name: "Send without email" })
    .click();
}
