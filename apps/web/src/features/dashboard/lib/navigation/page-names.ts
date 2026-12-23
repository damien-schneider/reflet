/**
 * One name for every page of a workspace, by its address below the workspace.
 * The menus, the crumbs, the titles, search and the browser tab all read it, so
 * a place never has two. A `*` stands for the thing a page is about.
 */
export const PAGE_NAMES = {
  "": "All requests",
  "/changelog": "Releases",
  "/changelog/*/edit": "Release",
  "/changelog/email-analytics": "Release emails",
  "/changelog/embed": "Changelog in your app",
  "/changelog/new": "New release",
  "/changelog/settings": "Changelog settings",
  "/feedback/*": "Request",
  "/feedback/duplicates": "Similar requests",
  "/feedback/review": "Review",
  "/in-app": "Install in your app",
  "/inbox": "Inbox",
  "/project/agents": "Agents and CLI",
  "/project/ai-sources": "AI sources",
  "/project/api-keys": "Keys",
  "/project/billing": "Billing",
  "/project/domains": "Domains",
  "/project/general": "General",
  "/project/github": "GitHub",
  "/project/members": "Members",
  "/project/portal": "Portal appearance",
  "/project/support-email": "Support email",
  "/project/webhooks": "Webhooks",
  "/project/widgets": "Widgets",
  "/roadmap": "Roadmap",
  "/roadmap/milestones": "Milestones",
  "/start": "Getting started",
  "/status": "Status",
  "/status/incidents": "All incidents",
  "/surveys": "Surveys",
  "/surveys/*": "Survey",
  "/surveys/*/edit": "Survey",
  "/surveys/*/responses": "Responses",
  "/trash": "Trash",
} as const;

export type PagePath = keyof typeof PAGE_NAMES;

/** An address that is written out, without the thing a page is about. */
type PlainPath = Exclude<PagePath, `${string}*${string}`>;

/** Where a page is and what it is called, for a crumb or a way back. */
export const pageLink = (slug: string, path: PlainPath) => ({
  href: `/dashboard/${slug}${path}`,
  label: PAGE_NAMES[path],
});

/** A new release turns into its draft with the first word somebody writes. */
const NEW_RELEASE: PagePath = "/changelog/new";

const NAMED_PATHS = Object.entries(PAGE_NAMES).map(([path, name]) => ({
  /** Its thing is what the tab should say: the page itself knows that name. */
  isAboutOneThing: path.includes("*") || path === NEW_RELEASE,
  name,
  parts: path.split("/").slice(1),
}));

const isAt = (parts: readonly string[], here: readonly string[]): boolean =>
  parts.length === here.length &&
  parts.every((part, index) => part === "*" || part === here[index]);

/** What the page at an address is called. A page with its own name wins. */
export const pageAt = (pathname: string) => {
  const here = pathname.split("/").filter(Boolean).slice(2);
  const found = NAMED_PATHS.filter(({ parts }) => isAt(parts, here));
  return found.find(({ parts }) => !parts.includes("*")) ?? found[0];
};
