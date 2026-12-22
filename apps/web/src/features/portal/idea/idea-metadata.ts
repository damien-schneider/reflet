import type { PortalSource } from "@/features/portal/lib/portal-request";
import { portalMetadata } from "@/features/portal/server/portal-metadata";
import { ideaOn } from "@/features/portal/server/read-idea";

const MAX_DESCRIPTION = 160;

export const ideaMetadata = async (source: PortalSource, text: string) => {
  const idea = await ideaOn(source, text);
  return await portalMetadata(source, {
    description: (name) =>
      idea?.description.trim().slice(0, MAX_DESCRIPTION) ||
      `An idea for ${name}. Vote for it and follow what happens.`,
    noIndex: idea === null,
    path: `/feedback/${text}`,
    title: (name) =>
      idea ? `${idea.title} – ${name}` : `Ideas and feedback for ${name}`,
  });
};
