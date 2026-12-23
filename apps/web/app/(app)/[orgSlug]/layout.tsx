import { isValidSlug } from "@reflet/backend/convex/organizations/slug";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PortalShell } from "@/features/portal/server/portal-shell";
import { readPortal } from "@/features/portal/server/read-portal";

/** Every page here names itself. What is left is an address without a page. */
export const metadata: Metadata = { title: { absolute: "Page not found" } };

export default async function PortalSlugLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const source = { slug: orgSlug };
  // "/docs/nope" is a page of ours that is missing, not a portal named "docs".
  if (!(isValidSlug(orgSlug) || (await readPortal(source)).org)) {
    notFound();
  }
  return <PortalShell source={source}>{children}</PortalShell>;
}
