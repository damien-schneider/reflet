import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { countOf, wordFor } from "@/lib/count-words";

export interface AnsweredRequest {
  /** Without the notes: those never leave the team. */
  commentCount: number;
}

export type Portal = Pick<RequestWorkspace, "isPublic">;

/**
 * What else people get to read once these hidden requests are approved. Nothing
 * does while the workspace is private.
 */
export const repliesGoingPublic = (
  hidden: readonly AnsweredRequest[],
  { isPublic }: Portal
): string | null => {
  const count = hidden.reduce((sum, request) => sum + request.commentCount, 0);
  if (count === 0 || !isPublic) {
    return null;
  }
  const whose = wordFor(hidden.length, "Its", "Their");
  return `${whose} ${countOf(count, "reply", "replies")} ${wordFor(count, "goes", "go")} public too`;
};

/** The same for one that waits, as a sentence beside Approve. */
export const repliesOnApproval = (
  request: AnsweredRequest,
  workspace: Portal
): string | null => {
  const replies = repliesGoingPublic([request], workspace);
  return replies && `${replies} once you approve it.`;
};
