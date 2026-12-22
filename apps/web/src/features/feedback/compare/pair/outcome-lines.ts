import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { votesText } from "@/components/request/vote/format-count";
import { firstNameOf } from "@/features/feedback/workspace/request-person";
import type { RequestCard } from "@/features/feedback/workspace/types";
import { countOf, wordFor } from "@/lib/count-words";

export type MergePreview = NonNullable<
  FunctionReturnType<typeof api.duplicates.compare.previewMerge>
>;

const bothText = (overlap: number): string => {
  if (overlap === 0) {
    return "";
  }
  const people = countOf(overlap, "person", "people");
  return ` ${people} voted on both and ${wordFor(overlap, "counts", "count")} once.`;
};

export const votesLine = ({
  movingAgainst,
  movingFor,
  overlap,
}: Pick<MergePreview, "movingAgainst" | "movingFor" | "overlap">): string => {
  const both = bothText(overlap);
  if (movingFor + movingAgainst === 0) {
    return overlap === 0 ? "It has no votes to move." : both.trim();
  }
  if (movingAgainst === 0) {
    const verb = wordFor(movingFor, "moves", "move");
    return `${votesText(movingFor)} ${verb} in.${both}`;
  }
  return `${movingFor} for and ${movingAgainst} against move in.${both}`;
};

export const followersLine = (count: number): string => {
  if (count === 0) {
    return "It has no followers to move.";
  }
  return `${countOf(count, "more person follows", "more people follow")} it.`;
};

/** What stays behind, and where to find it. */
export const historyLine = (
  { author }: Pick<RequestCard, "author">,
  repliesStaying: number
): string => {
  const name = firstNameOf(author);
  const kept = `${name ? `${name}’s request` : "The other request"} is listed in its history.`;
  if (repliesStaying === 0) {
    return kept;
  }
  const replies = `Its ${countOf(repliesStaying, "reply doesn’t", "replies don’t")} move.`;
  return `${kept} ${replies}`;
};
