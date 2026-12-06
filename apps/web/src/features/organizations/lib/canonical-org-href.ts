import { ROOT_DOMAIN } from "@/features/project/lib/root-domain";

interface OrgLocation {
  hash: string;
  hostname: string;
  pathname: string;
  port: string;
  search: string;
}

interface SlugChange {
  current: string;
  requested: string;
}

/**
 * Where a link made with an organization's old slug lives now: the same page
 * under the current slug, on its subdomain or under the path prefix.
 * Null when the location does not carry the old slug.
 */
export function canonicalOrgHref(
  location: OrgLocation,
  { current, requested }: SlugChange
): string | null {
  if (current === requested) {
    return null;
  }
  const suffix = `${location.search}${location.hash}`;
  if (location.hostname === `${requested}.${ROOT_DOMAIN}`) {
    const port = location.port ? `:${location.port}` : "";
    return `//${current}.${ROOT_DOMAIN}${port}${location.pathname}${suffix}`;
  }
  const prefix = `/${requested}`;
  const rest = location.pathname.slice(prefix.length);
  const startsWithSlug =
    location.pathname.startsWith(prefix) &&
    (rest === "" || rest.startsWith("/"));
  return startsWithSlug ? `/${current}${rest}${suffix}` : null;
}
