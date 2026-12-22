import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { portalMetadata } from "@/features/portal/server/portal-metadata";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";
import { ConversationPage } from "@/features/portal/support/conversation-page";
import {
  ContactPage,
  SupportPage,
} from "@/features/portal/support/support-page";

/** Conversations are private, so only who answers is read on the server. */
const readSupport = async (source: PortalSource) => {
  const request = await readPortal(source);
  const { org } = request;
  const profile = org?.supportEnabled
    ? await seedOf(
        fetchQuery(api.support.profile.queries.get, { organizationId: org._id })
      )
    : null;
  return { profile, request };
};

interface RouteProps {
  source: PortalSource;
}

export const supportMetadata = async (source: PortalSource) => {
  const { org } = await readPortal(source);
  return await portalMetadata(source, {
    description: (name) =>
      `Write to the team of ${name} and follow their answer. No account needed.`,
    noIndex: !org?.supportEnabled,
    path: "/support",
    title: (name) => `Contact ${name} support`,
  });
};

export async function SupportRoute({ source }: RouteProps) {
  return <SupportPage {...(await readSupport(source))} />;
}

/** The same form as `/support`, which is the one to find. */
export const contactMetadata = (source: PortalSource) =>
  portalMetadata(source, {
    description: (name) => `Write to the team of ${name}.`,
    noIndex: true,
    path: "/support/new",
    title: (name) => `New message – ${name}`,
  });

export async function ContactRoute({ source }: RouteProps) {
  return <ContactPage {...(await readSupport(source))} />;
}

export const conversationMetadata = (source: PortalSource) =>
  portalMetadata(source, {
    description: (name) => `A private conversation with ${name}.`,
    noIndex: true,
    path: "/support",
    title: (name) => `Conversation – ${name}`,
  });

export async function ConversationRoute({
  id: text,
  source,
}: RouteProps & { id: string }) {
  const [request, id] = await Promise.all([
    readPortal(source),
    seedOf(fetchQuery(api.support.conversations.resolveId, { id: text })),
  ]);
  return <ConversationPage id={id} request={request} />;
}
