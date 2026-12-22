import { PortalShell } from "@/features/portal/server/portal-shell";

export default async function PortalSlugLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  return <PortalShell source={{ slug: orgSlug }}>{children}</PortalShell>;
}
