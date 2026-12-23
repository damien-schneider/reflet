import type { BrowserContext, Page } from "@playwright/test";

/**
 * For tests about something else: the cookie question is already answered, so
 * it never lies over a button. The question itself is answered by hand in
 * account/workspace-creation.
 */
export const declineCookies = (visitor: BrowserContext | Page) =>
  visitor.addInitScript(() =>
    localStorage.setItem("cookie-consent", "rejected")
  );
