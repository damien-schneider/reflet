import { countOf } from "@/lib/count-words";

export interface ReplyCounts {
  commentCount: number;
  /** Only the team is told about its notes. */
  noteCount: number | null;
}

/** "3 replies", "3 replies, 1 team note", or "1 team note" with no reply yet. */
export const repliesText = ({
  commentCount,
  noteCount,
}: ReplyCounts): string => {
  const replies = countOf(commentCount, "reply", "replies");
  if (!noteCount) {
    return replies;
  }
  const notes = countOf(noteCount, "team note");
  return commentCount === 0 ? notes : `${replies}, ${notes}`;
};
