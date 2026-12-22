import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import type { PortalSource } from "@/features/portal/lib/portal-request";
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

export async function SupportRoute({ source }: RouteProps) {
  return <SupportPage {...(await readSupport(source))} />;
}

export async function ContactRoute({ source }: RouteProps) {
  return <ContactPage {...(await readSupport(source))} />;
}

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
