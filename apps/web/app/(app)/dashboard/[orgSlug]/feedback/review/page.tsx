import { ReviewPage } from "@/features/feedback/review/review-page";

export default async function ReviewRoute({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  return <ReviewPage slug={orgSlug} />;
}
