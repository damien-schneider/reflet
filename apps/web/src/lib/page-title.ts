export const SITE_NAME = "Reflet";

/** Next fills it in for the pages the server names. */
export const TITLE_TEMPLATE = `%s | ${SITE_NAME}`;

/** "Inbox · Acme | Reflet", for the pages the browser names. */
export const pageTitle = (...names: readonly (string | undefined)[]): string =>
  `${names.filter(Boolean).join(" · ")} | ${SITE_NAME}`;
