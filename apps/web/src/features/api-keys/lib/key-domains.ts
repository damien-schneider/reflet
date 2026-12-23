const DOMAIN_PATTERN =
  /^(\*\.)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?$|^localhost(:\d+)?$/;
const SCHEME = /^https?:\/\//;
const PATH = /[/?#].*$/;

export type DomainResult =
  { domain: string; error?: undefined } | { domain?: undefined; error: string };

/** Takes what people paste, a whole address too, and keeps the site. */
export function parseDomain(
  text: string,
  existing: readonly string[] = []
): DomainResult {
  const domain = text
    .trim()
    .toLowerCase()
    .replace(SCHEME, "")
    .replace(PATH, "");
  if (!DOMAIN_PATTERN.test(domain)) {
    return { error: "Enter a site like example.com or *.example.com." };
  }
  if (existing.includes(domain)) {
    return { error: `${domain} is already on the list.` };
  }
  return { domain };
}

const SHOWN_DOMAINS = 2;

/** "app.acme.com, acme.com +1" */
export function summarizeDomains(domains: readonly string[]): string {
  const rest = domains.length - SHOWN_DOMAINS;
  const shown = domains.slice(0, SHOWN_DOMAINS).join(", ");
  return rest > 0 ? `${shown} +${rest}` : shown;
}
