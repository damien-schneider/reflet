import { Text } from "@ctrl-ui/react/ui/typography";
import { publicationState } from "@reflet/backend/convex/feedback/property_values";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { countOf, wordFor } from "@/lib/count-words";

interface AnsweredRequest {
  /** Without the notes: those never leave the team. */
  commentCount: number;
}

type Portal = Pick<RequestWorkspace, "isPublic">;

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

interface WithRepliesGoingPublicProps {
  /** The choice that shows them to everyone. */
  children: string;
  /** Those that are public already do not count. */
  requests: readonly (AnsweredRequest &
    Parameters<typeof publicationState>[0])[];
  workspace: Portal;
}

/** An item of a menu, with the replies that go public when it is chosen. */
export function WithRepliesGoingPublic({
  children,
  requests,
  workspace,
}: WithRepliesGoingPublicProps) {
  const replies = repliesGoingPublic(
    requests.filter((request) => publicationState(request) !== "approved"),
    workspace
  );
  return replies ? (
    <span className="flex min-w-0 flex-col">
      {children}{" "}
      <Text as="span" size="caption" tone="muted">
        {replies}
      </Text>
    </span>
  ) : (
    children
  );
}
