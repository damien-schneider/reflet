import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { votesText } from "@/components/request/vote/format-count";
import { firstNameOf } from "@/features/feedback/workspace/request-person";
import type { RequestCard } from "@/features/feedback/workspace/types";

export type MergePreview = NonNullable<
  FunctionReturnType<typeof api.duplicates.compare.previewMerge>
>;

const bothText = (overlap: number): string => {
  if (overlap === 0) {
    return "";
  }
  return overlap === 1
    ? " 1 person voted on both and counts once."
    : ` ${overlap} people voted on both and count once.`;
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
    const verb = movingFor === 1 ? "moves" : "move";
    return `${votesText(movingFor)} ${verb} in.${both}`;
  }
  return `${movingFor} for and ${movingAgainst} against move in.${both}`;
};

export const followersLine = (count: number): string => {
  if (count === 0) {
    return "It has no followers to move.";
  }
  return count === 1
    ? "1 more person follows it."
    : `${count} more people follow it.`;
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
  const replies =
    repliesStaying === 1
      ? "Its 1 reply doesn’t move."
      : `Its ${repliesStaying} replies don’t move.`;
  return `${kept} ${replies}`;
};
