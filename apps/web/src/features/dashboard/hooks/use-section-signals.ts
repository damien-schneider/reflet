import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { sectionSignals } from "@/features/dashboard/lib/navigation/waiting";

/** What waits in each section of a workspace, live. */
export const useSectionSignals = (
  organizationId: Id<"organizations"> | undefined
) => {
  const args = organizationId ? { organizationId } : "skip";
  const waiting = useQuery(api.organizations.waiting.get, args);
  const status = useQuery(api.organizations.waiting.getStatus, args);
  return sectionSignals(waiting, status);
};
