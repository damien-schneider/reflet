import type { PortalSource } from "@/features/portal/lib/portal-request";
import { portalMetadata } from "@/features/portal/server/portal-metadata";
import { readPortal } from "@/features/portal/server/read-portal";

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

/** The same form as `/support`, which is the one to find. */
export const contactMetadata = (source: PortalSource) =>
  portalMetadata(source, {
    description: (name) => `Write to the team of ${name}.`,
    noIndex: true,
    path: "/support/new",
    title: (name) => `New message – ${name}`,
  });

export const conversationMetadata = (source: PortalSource) =>
  portalMetadata(source, {
    description: (name) => `A private conversation with ${name}.`,
    noIndex: true,
    path: "/support",
    title: (name) => `Conversation – ${name}`,
  });
