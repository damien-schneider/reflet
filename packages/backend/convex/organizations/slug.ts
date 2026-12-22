import { ConvexError } from "convex/values";
import { MAX_SLUG_LENGTH } from "../shared/constants";

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])$/;

const NON_SLUG_CHARS = /[^a-z0-9]+/g;
const EDGE_HYPHENS = /^-|-$/g;

const RESERVED_SLUGS: readonly string[] = [
  "about",
  "account",
  "accounts",
  "admin",
  "api",
  "app",
  "assets",
  "auth",
  "billing",
  "blog",
  "cdn",
  "changelog",
  "cookies",
  "custom-domain",
  "dashboard",
  "dev",
  "docs",
  "downloads",
  "embed",
  "features",
  "ftp",
  "help",
  "id",
  "ingest",
  "integrations",
  "invite",
  "legal",
  "login",
  "logos",
  "mail",
  "mcp",
  "ns1",
  "ns2",
  "oauth",
  "pending-invitations",
  "pricing",
  "privacy",
  "r",
  "reflet",
  "register",
  "root",
  "sdk",
  "sdk-demo",
  "security",
  "settings",
  "signin",
  "signup",
  "smtp",
  "sso",
  "staging",
  "start-pro",
  "static",
  "status",
  "subscriptions",
  "support",
  "system",
  "terms",
  "test",
  "test-tiptap",
  "verify",
  "widget",
  "widget-preview",
  "workspaces",
  "www",
];

const SUFFIX_LENGTH = 6;
const SUFFIX_RADIX = 36;

export const slugify = (value: string): string =>
  value.toLowerCase().replace(NON_SLUG_CHARS, "-").replace(EDGE_HYPHENS, "");

const trimEdges = (slug: string, length: number): string =>
  slug.slice(0, length).replace(EDGE_HYPHENS, "");

export const isValidSlug = (slug: string): boolean =>
  SLUG_PATTERN.test(slug) && !RESERVED_SLUGS.includes(slug);

export const withRandomSuffix = (base: string): string => {
  const head = trimEdges(base, MAX_SLUG_LENGTH - SUFFIX_LENGTH - 1) || "org";
  const suffix = Math.random()
    .toString(SUFFIX_RADIX)
    .slice(2, 2 + SUFFIX_LENGTH)
    .padEnd(SUFFIX_LENGTH, "0");
  return `${head}-${suffix}`;
};

export const deriveSlugFromName = (name: string): string => {
  const base = trimEdges(slugify(name), MAX_SLUG_LENGTH);
  return isValidSlug(base) ? base : withRandomSuffix(base);
};

export const assertValidSlug = (slug: string): void => {
  if (!SLUG_PATTERN.test(slug)) {
    throw new ConvexError(
      "Slugs must be 2-48 characters of lowercase letters, numbers and hyphens"
    );
  }
  if (RESERVED_SLUGS.includes(slug)) {
    throw new ConvexError("This slug is reserved");
  }
};
