import { ComparePage } from "@/features/feedback/compare/compare-page";

export default async function CompareRoute({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  return <ComparePage slug={orgSlug} />;
}
