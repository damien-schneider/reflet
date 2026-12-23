import { api } from "@reflet/backend/convex/_generated/api";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useQuery } from "convex/react";
import {
  countDone,
  setupHref,
  setupSteps,
} from "@/features/onboarding/lib/setup-steps";
import { useSideQuery } from "@/hooks/use-side-query";

export interface SetupProgress {
  done: number;
  href: string;
  total: number;
}

/** How far Getting started is, while there is something left to do. */
export function useSetupProgress(
  org: Pick<MemberOrganization, "_id" | "slug"> | undefined
): SetupProgress | null {
  const workspaces = useQuery(api.organizations.queries.list);
  const isOpen = workspaces?.some(
    ({ _id, setup }) => _id === org?._id && setup !== null
  );
  const { data: progress } = useSideQuery(
    api.organizations.first_visit.getSetup,
    org && isOpen ? { organizationId: org._id } : "skip"
  );
  if (!(org && progress?.showChecklist)) {
    return null;
  }
  const steps = setupSteps(progress.steps);
  return {
    done: countDone(steps),
    href: setupHref(org.slug),
    total: steps.length,
  };
}
