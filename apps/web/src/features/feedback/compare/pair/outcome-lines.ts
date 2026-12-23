import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { votesText } from "@/components/request/vote/format-count";
import { firstNameOf } from "@/features/feedback/workspace/request-person";
import type {
  RequestCard,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";
import { countOf, wordFor } from "@/lib/count-words";
import { andWords } from "@/lib/list-words";

export type MergePreview = NonNullable<
  FunctionReturnType<typeof api.duplicates.compare.previewMerge>
>;

type Staying = Pick<MergePreview, "notesStaying" | "repliesStaying">;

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

/** Votes and followers move along, also to a request they cannot open. */
export const audienceLine = (
  { publication }: Pick<RequestCard, "publication">,
  { isPublic }: Pick<RequestWorkspace, "isPublic">
): string | null => {
  if (publication === "pending") {
    return isPublic
      ? "It still waits for approval, so only your team can open it until then."
      : "It still waits for approval. Only your team can open it.";
  }
  return publication === "internal"
    ? "It is for the team only, so nobody else who voted or follows can open it."
    : null;
};

/** What stays behind, and where to find it. */
export const historyLine = (
  { author }: Pick<RequestCard, "author">,
  { notesStaying, repliesStaying }: Staying
): string => {
  const name = firstNameOf(author);
  const kept = `${name ? `${name}’s request` : "The other request"} is listed in its history.`;
  const staying = [
    repliesStaying > 0 ? countOf(repliesStaying, "reply", "replies") : [],
    notesStaying > 0 ? countOf(notesStaying, "team note") : [],
  ].flat();
  if (staying.length === 0) {
    return kept;
  }
  const verb = wordFor(repliesStaying + notesStaying, "doesn’t", "don’t");
  return `${kept} Its ${andWords(staying)} ${verb} move.`;
};
