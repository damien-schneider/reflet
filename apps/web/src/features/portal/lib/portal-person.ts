import type { Person } from "@/lib/person";

interface PublicAuthor {
  image?: string | null;
  kind?: string | null;
  name?: string | null;
}

/**
 * Somebody as the portal shows them. The team's own answers carry an email for
 * the dashboard. It is left out here, so members see what visitors see.
 */
export const portalPerson = (author: PublicAuthor | undefined): Person => ({
  avatarUrl: author?.image,
  name: author?.name || (author?.kind === "cli" ? "API" : "Someone"),
});
