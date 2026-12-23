import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import { isRecord } from "../../shared/json_record";

/** Why GitHub did not do what Reflet asked. The app has a sentence for each. */
export const githubFailure = v.union(
  v.literal("access_lost"),
  v.literal("busy"),
  /** GitHub sends webhooks to public addresses only. */
  v.literal("local_address"),
  v.literal("unavailable"),
  v.literal("unknown")
);
export type GithubFailure = Infer<typeof githubFailure>;

/** What to do about it. Reads well after "The last sync failed." */
export const GITHUB_FAILURE_TEXT: Record<GithubFailure, string> = {
  access_lost:
    "GitHub no longer lets Reflet into this repository. Connect it again.",
  busy: "Reflet asked GitHub for too much at once. Try again in an hour.",
  local_address:
    "GitHub can’t reach a local address. Turn this on in your deployed workspace, or use a tunnel.",
  unavailable: "GitHub has a problem of its own. Try again in a few minutes.",
  unknown: "Try again, and connect GitHub again if it keeps failing.",
};

const REFUSAL_KIND = "GithubRefusal";
const ACCESS_STATUSES: ReadonlySet<number> = new Set([401, 403, 404, 410, 451]);
const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_SERVER_ERROR = 500;
const RATE_LIMIT_PATTERN = /rate limit/i;
const LOCAL_ADDRESS_PATTERN =
  /localhost|not reachable over the public internet/i;
const LOGGED_TEXT_LENGTH = 300;

const failureOf = (status: number, text: string): GithubFailure => {
  if (status === HTTP_TOO_MANY_REQUESTS || RATE_LIMIT_PATTERN.test(text)) {
    return "busy";
  }
  if (ACCESS_STATUSES.has(status)) {
    return "access_lost";
  }
  if (status >= HTTP_SERVER_ERROR) {
    return "unavailable";
  }
  return LOCAL_ADDRESS_PATTERN.test(text) ? "local_address" : "unknown";
};

/**
 * The error to throw when GitHub refuses. Its own words go to the log: they
 * are JSON for developers. Only the data of a ConvexError outlives `runAction`.
 */
export async function githubRefusal(
  response: Response,
  doing: string
): Promise<ConvexError<{ failure: GithubFailure; kind: string }>> {
  const text = await response.text().catch(() => "");
  console.error(
    `[github] Refused while ${doing}: ${response.status} ${text.slice(0, LOGGED_TEXT_LENGTH)}`
  );
  return new ConvexError({
    failure: failureOf(response.status, text),
    kind: REFUSAL_KIND,
  });
}

export const isGithubFailure = (value: unknown): value is GithubFailure =>
  githubFailure.members.some((member) => member.value === value);

/** Rows from before the codes hold GitHub's own text, which nobody is shown. */
export const readGithubFailure = (
  stored: string | undefined
): GithubFailure | undefined => {
  if (stored === undefined) {
    return;
  }
  return isGithubFailure(stored) ? stored : "unknown";
};

/** Undefined when the refusal is not one of GitHub. */
export const readGithubRefusal = (data: unknown): GithubFailure | undefined =>
  isRecord(data) && data.kind === REFUSAL_KIND && isGithubFailure(data.failure)
    ? data.failure
    : undefined;

export const githubFailureOf = (error: unknown): GithubFailure =>
  (error instanceof ConvexError ? readGithubRefusal(error.data) : undefined) ??
  "unknown";
