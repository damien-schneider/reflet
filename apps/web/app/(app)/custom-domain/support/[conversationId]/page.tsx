import type { Metadata } from "next";
import { readDomainSource } from "@/features/portal/server/read-portal";
import {
  ConversationRoute,
  conversationMetadata,
} from "@/features/portal/support/support-route";

interface PageProps {
  params: Promise<{ conversationId: string }>;
}

export const generateMetadata = async (): Promise<Metadata> =>
  await conversationMetadata(await readDomainSource());

export default async function DomainConversationPage({ params }: PageProps) {
  const { conversationId } = await params;
  return (
    <ConversationRoute id={conversationId} source={await readDomainSource()} />
  );
}
