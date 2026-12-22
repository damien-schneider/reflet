import type { Metadata } from "next";
import type { PortalRequest } from "@/features/portal/lib/portal-request";
import { basePathOf } from "@/features/portal/lib/portal-request";
import { readPortal } from "@/features/portal/server/read-portal";
import { generatePageMetadata } from "@/lib/seo-config";

/**
 * Our address, or the customer's own when that is where the page was opened:
 * each one is the original of what it serves.
 */
export const portalUrlPath = (request: PortalRequest, path = ""): string =>
  `${basePathOf(request.source)}${path}`;

/**
 * The name visitors know the workspace by. A private one keeps its address as
 * its name, so nothing leaks into a title.
 */
export const portalName = ({ org, source }: PortalRequest): string =>
  org?.name ?? ("slug" in source ? source.slug : source.domain);

interface PortalPageMetadata {
  description: (name: string) => string;
  noIndex?: boolean;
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
  { description, noIndex = false, path = "", title }: PortalPageMetadata
): Promise<Metadata> => {
  const request = await readPortal(source);
  const name = portalName(request);
  const metadata = generatePageMetadata({
    description: description(name),
    keywords: [name],
    noIndex: noIndex || request.org === null,
    path: portalUrlPath(request, path),
    title: title(name),
  });
  const named: Metadata = {
    ...metadata,
    openGraph: { ...metadata.openGraph, siteName: name },
    title: { absolute: title(name) },
  };
  return "domain" in source ? onOwnDomain(named, source.domain, path) : named;
};
