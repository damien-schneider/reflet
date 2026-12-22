import type { PropDefinition } from "@/components/docs/reference/props-table";

/** What every voting component takes, around its own change callback. */
export function voteRootProps(
  onVoteChange: PropDefinition
): readonly PropDefinition[] {
  return [
    {
      default: "0",
      description: "Votes for, to start with. The card counts from there.",
      name: "defaultUpvotes",
      type: "number",
    },
    {
      default: "0",
      description: "Votes against, to start with.",
      name: "defaultDownvotes",
      type: "number",
    },
    onVoteChange,
    {
      description:
        "Votes for, held by your app. Passing it hands you the whole state.",
      name: "upvotes",
      type: "number",
    },
    {
      default: "0",
      description: "Votes against, held by your app.",
      name: "downvotes",
      type: "number",
    },
    {
      default: "null",
      description: "What the current person voted, held by your app.",
      name: "voteType",
      type: '"upvote" | "downvote" | null',
    },
    {
      description:
        "Called with the pressed direction. Update `upvotes`, `downvotes` and `voteType` here.",
      name: "onVote",
      type: '(direction: "upvote" | "downvote") => void',
    },
  ];
}
