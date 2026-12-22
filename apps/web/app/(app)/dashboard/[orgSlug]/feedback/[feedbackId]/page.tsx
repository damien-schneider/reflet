import { RequestPage } from "@/features/feedback/request/request-page";

export default async function RequestRoute({
  params,
}: {
  params: Promise<{ feedbackId: string; orgSlug: string }>;
}) {
  const { feedbackId, orgSlug } = await params;
  return <RequestPage requestParam={feedbackId} slug={orgSlug} />;
}
