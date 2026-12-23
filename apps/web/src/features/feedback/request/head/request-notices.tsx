"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { publicationState } from "@reflet/backend/convex/feedback/property_values";
import Link from "next/link";
import { Notice } from "@/components/state/notice";
import { repliesOnApproval } from "@/features/feedback/actions/replies-going-public";
import { useChangeAudience } from "@/features/feedback/actions/use-change-audience";
import { requestHref } from "@/features/feedback/workspace/request-links";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";

interface RequestNoticesProps {
  request: RequestDetail;
  workspace: RequestWorkspace;
}

const waitingText = ({ request, workspace }: RequestNoticesProps): string =>
  [
    workspace.isPublic
      ? "Waiting for approval. Only your team sees it until then."
      : "Waiting for approval. Only your team sees it.",
    repliesOnApproval(request, workspace),
  ]
    .filter(Boolean)
    .join(" ");

/** What somebody has to know before anything else on the page. */
export function RequestNotices({ request, workspace }: RequestNoticesProps) {
  const changeAudience = useChangeAudience();
  const { mergedInto } = request;
  if (mergedInto) {
    return (
      <Notice
        action={
          <ButtonLink
            render={<Link href={requestHref(workspace.slug, mergedInto._id)} />}
            variant="surface"
          >
            Open it
          </ButtonLink>
        }
      >
        Merged into {mergedInto.title}. Its votes and followers are there now.
      </Notice>
    );
  }
  if (publicationState(request) !== "pending") {
    return null;
  }
  return (
    <Notice
      action={
        workspace.isAdmin ? (
          <Button
            onClick={() => changeAudience([request], "approved")}
            variant="surface"
          >
            Approve
          </Button>
        ) : undefined
      }
    >
      {workspace.isAdmin
        ? waitingText({ request, workspace })
        : "Waiting for an admin to approve it. Only your team sees it."}
    </Notice>
  );
}
