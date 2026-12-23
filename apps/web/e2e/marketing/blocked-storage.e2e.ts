import { expect, test } from "@playwright/test";

const PAGES = ["/", "/pricing", "/blog", "/docs", "/auth/sign-in"];

/** Where cookies are blocked, touching the storage of the browser throws. */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    for (const storage of ["localStorage", "sessionStorage"]) {
      Object.defineProperty(window, storage, {
        get: () => {
          throw new DOMException("Access is denied.", "SecurityError");
        },
      });
    }
  });
});

for (const path of PAGES) {
  test(`${path} opens for a visitor who blocks cookies`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole("button", { name: "Decline" }).click();
    await expect(
      page.getByRole("region", { name: "Cookie consent" })
    ).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Something went wrong")).toBeHidden();
  });
}
