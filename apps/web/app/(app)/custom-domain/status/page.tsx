import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { generatePageMetadata } from "@/lib/seo-config";
import CustomDomainStatusPageClient from "./page-client";

export async function generateMetadata(): Promise<Metadata> {
  const host = (await headers()).get("host")?.split(":")[0];
  const org = host
    ? await fetchQuery(api.domains.queries.getByCustomDomain, {
        domain: host,
      }).catch(() => null)
    : null;
  const orgName = org?.name ?? "Service";

  return generatePageMetadata({
    description: `Live status, uptime and incidents for ${orgName} services. Subscribe to get notified about outages.`,
    keywords: ["status", "uptime", "incidents", "system status", orgName],
    path: org ? `/${org.slug}/status` : "/status",
    title: `${orgName} status`,
  });
}

export default function CustomDomainStatusPage() {
  return <CustomDomainStatusPageClient />;
}
