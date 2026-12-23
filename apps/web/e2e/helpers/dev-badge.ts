import type { Page } from "@playwright/test";

/**
 * The dev server draws its own round button in a corner. On a phone it lies
 * over "Menu", in the widget demo over the launcher. Customers never see it.
 */
export const hideDevBadge = (page: Page) =>
  page.addInitScript(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("nextjs-portal { display: none; }");
    document.adoptedStyleSheets.push(sheet);
  });
