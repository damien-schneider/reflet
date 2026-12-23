import type { Metadata } from "next";
import type { PortalRequest } from "@/features/portal/lib/portal-request";
import { basePathOf } from "@/features/portal/lib/portal-request";
import { readPortal } from "@/features/portal/server/read-portal";
import { generatePageMetadata } from "@/lib/seo-config";

/**
 * Our address, or the customer's own when that is where the page was opened:
 * each one is the original of what it serves.
 */
const portalUrlPath = (request: PortalRequest, path = ""): string =>
  `${basePathOf(request.source)}${path}`;

/**
 * The name visitors know the workspace by. A private one keeps its address as
 * its name, so nothing leaks into a title.
 */
const portalName = ({ org, source }: PortalRequest): string =>
  org?.name ?? ("slug" in source ? source.slug : source.domain);

interface PortalPageMetadata {
  description: (name: string) => string;
  /** The address of a feed that follows the page. */
  feed?: string;
  noIndex?: boolean;
  ogImage?: string;
  path?: string;
  title: (name: string) => string;
}

const onOwnDomain = (metadata: Metadata, domain: string, path: string) => {
  const url = `https://${domain}${path}`;
  return {
    ...metadata,
    alternates: { ...metadata.alternates, canonical: url },
    openGraph: { ...metadata.openGraph, url },
  };
};

export const portalMetadata = async (
  source: PortalRequest["source"],
  { path = "", ...page }: PortalPageMetadata
): Promise<Metadata> => {
  const request = await readPortal(source);
  const name = portalName(request);
  const title = page.title(name);
  const metadata = generatePageMetadata({
    description: page.description(name),
    noIndex: page.noIndex || request.org === null,
    ogImage: page.ogImage,
    path: portalUrlPath(request, path),
    title,
  });
  const named: Metadata = {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      ...(page.feed ? { types: { "application/rss+xml": page.feed } } : {}),
    },
    authors: [{ name }],
    keywords: [name, "ideas", "feedback", "roadmap", "changelog"],
    openGraph: { ...metadata.openGraph, siteName: name },
    // Private or missing: only the browser learns which, and names the page.
    title: request.org ? { absolute: title } : null,
  };
  return "domain" in source ? onOwnDomain(named, source.domain, path) : named;
};
