import { pageUrl } from "@reflet/widget-core/dom/page";

/** Where the visitor was, for the team that reads their idea. */
export const pageContext = (): Record<string, unknown> => ({
  language: navigator.language,
  pageTitle: document.title.slice(0, 300),
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  url: pageUrl(),
  userAgent: navigator.userAgent.slice(0, 600),
  viewport: {
    devicePixelRatio: window.devicePixelRatio,
    height: window.innerHeight,
    width: window.innerWidth,
  },
});
