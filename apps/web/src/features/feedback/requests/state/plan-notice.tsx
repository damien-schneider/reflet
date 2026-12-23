"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import Link from "next/link";
import { Notice } from "@/components/state/notice";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { useSideQuery } from "@/hooks/use-side-query";

/** Worth a word before the limit stops somebody in the middle of writing. */
const NEARLY_FULL = 0.8;

const limitText = (used: number, limit: number, isOwner: boolean): string => {
  const who = isOwner ? "" : " An owner can change the plan.";
  return used >= limit
    ? `Your plan holds ${limit} requests and you have ${used}. New ones can’t be added.${who}`
    : `${used} of the ${limit} requests in your plan are used.${who}`;
};

/** Only there when the plan is nearly full. */
export function PlanNotice({ workspace }: { workspace: RequestWorkspace }) {
  const { data: billing } = useSideQuery(api.billing.queries.getStatus, {
    organizationId: workspace.id,
  });
  if (!billing) {
    return null;
  }
  const { isOwner, limits, usage } = billing;
  if (usage.feedback < limits.maxFeedback * NEARLY_FULL) {
    return null;
  }
  return (
    <Notice
      action={
        isOwner ? (
          <ButtonLink
            render={
              <Link href={`/dashboard/${workspace.slug}/project/billing`} />
            }
            size="sm"
            variant="surface"
          >
            See plans
          </ButtonLink>
        ) : undefined
      }
      tone="limit"
    >
      {limitText(usage.feedback, limits.maxFeedback, isOwner)}
    </Notice>
  );
}
