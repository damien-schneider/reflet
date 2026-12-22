/** The pages of the account, by the `?tab=` that links in emails already use. */
export const ACCOUNT_PAGES = [
  { id: "profile", label: "Profile" },
  { id: "notifications", label: "Notifications" },
  { id: "devtools", label: "Connected apps" },
] as const;

export type AccountPageId = (typeof ACCOUNT_PAGES)[number]["id"];

const ACCOUNT_PATH = "/dashboard/account";

export const accountPageHref = (id: AccountPageId): string =>
  id === "profile" ? ACCOUNT_PATH : `${ACCOUNT_PATH}?tab=${id}`;

/** Email and password were tabs of their own; their links open the profile. */
export const findAccountPage = (tab: string | null) =>
  ACCOUNT_PAGES.find(({ id }) => id === tab) ?? ACCOUNT_PAGES[0];
