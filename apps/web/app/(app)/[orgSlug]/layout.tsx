import type { Metadata } from "next";

import { JsonLd } from "@/components/json-ld";
import { fetchPublicOrgName } from "@/features/public-org/lib/public-org-name";
import { generatePageMetadata } from "@/lib/seo-config";
import { getBreadcrumbJsonLd, getOrgPageJsonLd } from "@/lib/seo-json-ld";

import PublicOrgLayoutClient from "./layout-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}): Promise<Metadata> {
  const { orgSlug } = await params;
  const orgName = await fetchPublicOrgName(orgSlug);

  return generatePageMetadata({
    description: `Submit feature requests and feedback for ${orgName}. Vote on ideas and help shape the product.`,
    keywords: ["feedback", "feature requests", "product feedback", orgName],
    path: `/${orgSlug}`,
    title: `Feedback – ${orgName}`,
  });
}

export default async function PublicOrgLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const orgName = await fetchPublicOrgName(orgSlug);

  const jsonLd = getOrgPageJsonLd({ orgName, orgSlug });

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: orgName, path: `/${orgSlug}` },
  ]);

  return (
    <>
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <PublicOrgLayoutClient params={params}>{children}</PublicOrgLayoutClient>
    </>
  );
}
