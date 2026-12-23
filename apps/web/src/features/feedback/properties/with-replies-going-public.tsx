import { Text } from "@ctrl-ui/react/ui/typography";
import { publicationState } from "@reflet/backend/convex/feedback/property_values";
import type {
  AnsweredRequest,
  Portal,
} from "@/features/feedback/actions/replies-going-public";
import { repliesGoingPublic } from "@/features/feedback/actions/replies-going-public";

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
