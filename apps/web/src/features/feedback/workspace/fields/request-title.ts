import { MAX_TITLE_LENGTH } from "@reflet/backend/convex/shared/constants";
import { countOf } from "@/lib/count-words";

/** Known while somebody still types, so nobody hears about it after sending. */
export const titleTooLong = (title: string): string | null => {
  const extra = title.trim().length - MAX_TITLE_LENGTH;
  return extra > 0
    ? `The title is ${countOf(extra, "character")} too long.`
    : null;
};

/** Why a request cannot be saved under this title, or null when it can. */
export const titleProblem = (title: string): string | null =>
  title.trim() === ""
    ? "Say in a few words what people need."
    : titleTooLong(title);
