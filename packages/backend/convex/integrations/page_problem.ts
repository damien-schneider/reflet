import type { Infer } from "convex/values";
import { v } from "convex/values";
import { NonPublicUrlError } from "../shared/outbound/public_fetch";

/** Why the AI could not read a page. The app has a sentence for each. */
export const pageProblem = v.union(
  v.literal("not_found"),
  /** The address leads nowhere, or into a private network. */
  v.literal("not_public"),
  /** The page asks for a login, or its site turns robots away. */
  v.literal("refused"),
  v.literal("unreachable")
);
export type PageProblem = Infer<typeof pageProblem>;

const GONE_STATUSES: ReadonlySet<number> = new Set([404, 410]);
const REFUSED_STATUSES: ReadonlySet<number> = new Set([401, 403, 429, 451]);

export const problemOfStatus = (status: number): PageProblem => {
  if (GONE_STATUSES.has(status)) {
    return "not_found";
  }
  return REFUSED_STATUSES.has(status) ? "refused" : "unreachable";
};

export const problemOfFetch = (error: unknown): PageProblem =>
  error instanceof NonPublicUrlError ? "not_public" : "unreachable";

/** Rows from before the codes hold a raw error text, which nobody is shown. */
export const readPageProblem = (
  stored: string | undefined
): PageProblem | undefined => {
  if (stored === undefined) {
    return;
  }
  return (
    pageProblem.members.find(({ value }) => value === stored)?.value ??
    "unreachable"
  );
};
