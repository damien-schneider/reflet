const SAFE_PROTOCOLS: ReadonlySet<string> = new Set([
  "http:",
  "https:",
  "mailto:",
]);

const protocolOf = (href: string): string | null =>
  URL.parse(href)?.protocol ?? null;

/** Nothing but web and mail addresses: a release may quote a stranger. */
export const isSafeHref = (href: string): boolean =>
  SAFE_PROTOCOLS.has(protocolOf(href) ?? "");

/** A video plays inside the page, so it has to come over a safe connection. */
export const isVideoHref = (href: unknown): href is string =>
  typeof href === "string" && protocolOf(href) === "https:";
