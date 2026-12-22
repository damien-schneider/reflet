import type { Page } from "@playwright/test";

/**
 * Our own feedback widget asks the live service for its settings, from any
 * address. For tests about something else, it gets an answer without the
 * network.
 */
export const stubLiveService = (page: Page) =>
  page.route("**/api/v1/widget/config**", (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: {},
    })
  );
