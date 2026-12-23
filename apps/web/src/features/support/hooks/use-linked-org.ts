import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";

/** The public side of the team behind a link. Null while it is private. */
export const useLinkedOrg = (slug: string | undefined) =>
  useQuery(api.organizations.queries.getBySlug, slug ? { slug } : "skip") ??
  null;
