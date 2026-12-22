import { ProjectBoundary } from "@/features/project/components/project-boundary";

export default async function ManageChangelogLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  return <ProjectBoundary orgSlug={orgSlug}>{children}</ProjectBoundary>;
}
