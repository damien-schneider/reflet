import { expect, test } from "@playwright/test";
import { openPanel } from "./open-devtools";

const CONNECTED_ACCOUNT = /Acme design and development$/;

test("Board reconnects after consent and allows disconnecting by keyboard", async ({
  page,
}) => {
  let connected = false;
  await page.route("**/api/reflet-devtools/status", (route) =>
    route.fulfill({
      json: {
        board: connected
          ? {
              kind: "connected",
              organizationName: "Acme design and development",
            }
          : { canConnect: true, kind: "disconnected" },
        editor: "vscode",
        machineAccounts: [],
        marker: "reflet-devtools",
      },
    })
  );
  await page.route("**/api/reflet-devtools/connect/start", (route) =>
    route.fulfill({
      json: { authorizeUrl: "http://localhost:3003/auth/devtools" },
    })
  );
  await page.route(
    "**/api/reflet-devtools/proxy/api/v1/feedback/list**",
    (route) => route.fulfill({ json: { hasMore: false, items: [], total: 0 } })
  );
  await page.route("**/api/reflet-devtools/connect/disconnect", (route) => {
    connected = false;
    return route.fulfill({ json: { revoked: true } });
  });
  await page.goto("/sdk-demo");
  await openPanel(page);
  const connectButton = page.getByRole("button", { name: "Connect to Reflet" });
  await connectButton.focus();
  const popupReady = page.waitForEvent("popup");
  await page.keyboard.press("Enter");
  const popup = await popupReady;
  await expect(
    page.getByRole("link", { name: "Open Reflet again" })
  ).toBeVisible();
  await popup.close();
  connected = true;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  const account = page.getByRole("button", { name: CONNECTED_ACCOUNT });
  await expect(account).toBeVisible();
  await account.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("menuitem", { name: "Disconnect" })
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(connectButton).toBeVisible();
});
