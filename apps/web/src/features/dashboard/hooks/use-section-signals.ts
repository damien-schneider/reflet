import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { sectionSignals } from "@/features/dashboard/lib/navigation/waiting";
import { useSideQuery } from "@/hooks/use-side-query";

/** What waits in each section of a workspace, live. */
export const useSectionSignals = (
  organizationId: Id<"organizations"> | undefined
) => {
  const args = organizationId ? { organizationId } : "skip";
  const { data: waiting } = useSideQuery(api.organizations.waiting.get, args);
  const { data: status } = useSideQuery(
    api.organizations.waiting.getStatus,
    args
  );
  return sectionSignals(waiting, status);
};
