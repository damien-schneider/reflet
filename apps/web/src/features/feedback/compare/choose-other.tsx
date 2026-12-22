"use client";

import { useRouter } from "next/navigation";
import { FindRequest } from "@/features/feedback/compare/find-request";
import { useRequest } from "@/features/feedback/request/use-request";
import { compareHref } from "@/features/feedback/workspace/request-links";
import { RequestsSubpage } from "@/features/feedback/workspace/requests-subpage";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";

interface ChooseOtherProps {
  /** From the address, so it can be anything. */
  param: string;
  workspace: RequestWorkspace;
}

/** One request is known: finds the other one. */
export function ChooseOther({ param, workspace }: ChooseOtherProps) {
  const router = useRouter();
  const request = useRequest(param, workspace.id);
  const { slug } = workspace;
  const pick = (secondId: string) =>
    request
      ? router.replace(compareHref(slug, { firstId: request._id, secondId }))
      : router.replace(compareHref(slug, { firstId: secondId }));
  return (
    <RequestsSubpage
      crumb="Similar requests"
      slug={slug}
      summary={
        request === undefined
          ? null
          : `Pick the one to compare with ${request ? `“${request.title}”` : "another"}.`
      }
      title="Which request says the same?"
    >
      <div className="max-w-160">
        <FindRequest
          hasCard
          onPick={({ _id }) => pick(_id)}
          similarTo={request ?? undefined}
          workspaceId={workspace.id}
        />
      </div>
    </RequestsSubpage>
  );
}
