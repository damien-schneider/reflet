import type { Locator, Page, WebSocketRoute } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { addRequest, openEmptyWorkspace } from "../helpers/requests";

const CONVEX_SOCKET = /\/api\/[^/]+\/sync(?:\?|$)/;
const TITLE = "Export requests to a spreadsheet";
const PHONE = { height: 844, width: 390 };
const DESKTOP = { height: 900, width: 1440 };

const LIST_QUERY = "feedback/list:listByOrganization";

/** Holds back the question for the list for as long as somebody wants. */
class SlowServer {
  #isHeld = false;
  #waiting: (() => void)[] = [];

  hold(): void {
    this.#isHeld = true;
  }

  letGo(): void {
    this.#isHeld = false;
    for (const deliver of this.#waiting) {
      deliver();
    }
    this.#waiting = [];
  }

  /** Between the page and the server. What comes after waits in line. */
  route = (socket: WebSocketRoute): void => {
    const server = socket.connectToServer();
    socket.onMessage((message) => {
      const mustWait =
        this.#waiting.length > 0 || message.toString().includes(LIST_QUERY);
      if (this.#isHeld && mustWait) {
        this.#waiting.push(() => server.send(message));
      } else {
        server.send(message);
      }
    });
  };
}

/** The page replaces its skeleton while it loads, so a look can come too late. */
const placeOf = async (
  locator: Locator,
  looksLeft = 5
): Promise<{ x: number; y: number }> => {
  const box = await locator.boundingBox();
  if (box) {
    return { x: box.x, y: box.y };
  }
  if (looksLeft === 0) {
    throw new Error("Nothing is there to measure");
  }
  return placeOf(locator, looksLeft - 1);
};

const pageWidth = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth);

test("all requests keep their place while they load", async ({ page }) => {
  test.setTimeout(180_000);
  const slug = await openEmptyWorkspace(page, "Loading");
  await addRequest(page, TITLE);
  const heading = page.getByRole("heading", { level: 1, name: "All requests" });
  const loading = page
    .getByRole("status")
    .filter({ hasText: "Loading requests" });

  const server = new SlowServer();
  await page.routeWebSocket(CONVEX_SOCKET, server.route);
  for (const size of [DESKTOP, PHONE]) {
    await page.setViewportSize(size);
    server.hold();
    await page.goto(`/dashboard/${slug}`);
    await expect(heading).toBeVisible({ timeout: 30_000 });
    await expect(loading).toBeAttached();
    const before = await placeOf(heading);
    expect(await pageWidth(page)).toBe(size.width);

    server.letGo();
    await expect(page.getByRole("link", { name: TITLE })).toBeVisible({
      timeout: 30_000,
    });
    await expect(loading).toHaveCount(0);
    expect(await placeOf(heading)).toEqual(before);
    expect(await pageWidth(page)).toBe(size.width);
  }
});
