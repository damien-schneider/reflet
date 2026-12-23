/** Set by the proxy: the address a visitor typed, for pages behind a rewrite. */
export const CUSTOM_DOMAIN_HEADER = "x-custom-domain";

/** "Feedback.acme.com:3000" → "feedback.acme.com" */
export const domainOf = (headers: Pick<Headers, "get">): string => {
  const host = headers.get(CUSTOM_DOMAIN_HEADER) ?? headers.get("host") ?? "";
  return host.split(":")[0]?.toLowerCase() ?? "";
};

/**
 * `acme.reflet.app/roadmap` is the page `/acme/roadmap`. The links on it start
 * with the workspace already, so it is not put in front a second time.
 */
export const subdomainPath = (slug: string, pathname: string): string =>
  pathname === `/${slug}` || pathname.startsWith(`/${slug}/`)
    ? pathname
    : `/${slug}${pathname}`;
