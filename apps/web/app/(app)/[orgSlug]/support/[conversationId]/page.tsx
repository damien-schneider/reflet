import type { Metadata } from "next";
import {
  ConversationRoute,
  conversationMetadata,
} from "@/features/portal/support/support-route";

interface PageProps {
  params: Promise<{ conversationId: string; orgSlug: string }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> =>
  await conversationMetadata({ slug: (await params).orgSlug });

export default async function PortalConversationPage({ params }: PageProps) {
  const { conversationId, orgSlug } = await params;
  return <ConversationRoute id={conversationId} source={{ slug: orgSlug }} />;
}
