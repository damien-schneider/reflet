import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import type {
  SearchGroup,
  SearchRow,
} from "@/features/command-palette/lib/rows/search-row";
import { withRows } from "@/features/command-palette/lib/rows/search-row";
import { countText } from "@/lib/count-words";

export type PersonProfile = NonNullable<
  FunctionReturnType<typeof api.people.profile.get>
>;

interface Counted {
  count: number;
  hasMore: boolean;
}

const howMany = ({ count, hasMore }: Counted): string =>
  countText({ count, isPartial: hasMore });

type Asked = PersonProfile["requests"]["latest"][number];
type Voted = PersonProfile["votes"]["latest"][number];

const requestRow = (
  base: string,
  { id, stage, title }: Pick<Asked | Voted, "id" | "stage" | "title">
): SearchRow => ({
  id: `request-${id}`,
  mark: { kind: "product", name: "feedback" },
  meta: stage?.name,
  target: { href: `${base}/feedback/${id}`, kind: "link" },
  title,
  verb: "Open request",
});

/** Everything one person sent, newest first in each group. */
export const personGroups = (
  { conversations, requests, votes }: PersonProfile,
  slug: string
): SearchGroup[] => {
  const base = `/dashboard/${slug}`;
  return withRows([
    {
      count: conversations ? howMany(conversations) : undefined,
      id: "conversations",
      label: "Conversations",
      rows: (conversations?.latest ?? []).map(
        ({ id, lastMessageAt, preview, subject }): SearchRow => ({
          id: `conversation-${id}`,
          mark: { kind: "product", name: "inbox" },
          metaAt: lastMessageAt,
          snippet: subject ? preview : undefined,
          target: { href: `${base}/inbox?conversation=${id}`, kind: "link" },
          title: subject ?? preview ?? "Conversation",
          verb: "Open conversation",
        })
      ),
    },
    {
      count: howMany(requests),
      id: "requests",
      label: "Asked for",
      rows: requests.latest.map((request) => requestRow(base, request)),
    },
    {
      count: howMany(votes),
      id: "votes",
      label: "Voted on",
      rows: votes.latest.map((vote) => ({
        ...requestRow(base, vote),
        id: `vote-${vote.id}`,
        snippet: vote.voteType === "downvote" ? "Voted against" : undefined,
      })),
    },
  ]);
};
