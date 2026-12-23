/** The part of the account page about notifications. */
export const NOTIFICATIONS_ID = "notifications";

/**
 * Every page of a portal, whichever address it is read from: `/acme/roadmap`
 * on reflet.app and `/roadmap` on the customer's own domain.
 */
export const portalLinks = (basePath: string) => ({
  /** Only on our own address: people sign in there. */
  account: `${basePath}/account`,
  changelog: `${basePath}/changelog`,
  contact: `${basePath}/support/new`,
  conversation: (id: string) => `${basePath}/support/${id}`,
  home: basePath || "/",
  idea: (id: string) => `${basePath}/feedback/${id}`,
  milestones: `${basePath}/roadmap/milestones`,
  notificationSettings: `${basePath}/account#${NOTIFICATIONS_ID}`,
  release: (id: string) => `${basePath}/changelog/${id}`,
  roadmap: `${basePath}/roadmap`,
  shipped: (id: string) => `${basePath}/shipped/${id}`,
  status: `${basePath}/status`,
  support: `${basePath}/support`,
});

export type PortalLinks = ReturnType<typeof portalLinks>;

export type PortalSection =
  "changelog" | "feedback" | "roadmap" | "status" | "support";

const SECTIONS = ["changelog", "roadmap", "status", "support"] as const;

/** On the server a page of a customer's domain still has our own address. */
const REWRITTEN = /^\/custom-domain(?=\/|$)/;

/**
 * Ideas are the front door, so everything else belongs to them. Null for your
 * account, which is no page of the company.
 */
export const portalSectionOf = (
  pathname: string,
  basePath: string
): PortalSection | null => {
  const isInside = pathname === basePath || pathname.startsWith(`${basePath}/`);
  const path = isInside
    ? pathname.slice(basePath.length).replace(REWRITTEN, "")
    : pathname;
  const [, first] = path.split("/");
  if (first === "account") {
    return null;
  }
  return SECTIONS.find((section) => section === first) ?? "feedback";
};
