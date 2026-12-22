import { TrashPage } from "@/features/feedback/trash/trash-page";

export default async function TrashRoute({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  return <TrashPage slug={orgSlug} />;
}
