import { z } from "zod";
import type { Id } from "../../../_generated/dataModel";
import { GITHUB_API_URL, githubApiHeaders } from "../github_constants";
import { githubRefusal } from "../github_failure";
import { fetchAllPages } from "../github_pagination";
import { feedbackIdFromIssueBody } from "../issue_body";

/** GitHub's clock and ours differ a little. */
const CLOCK_SLACK_MS = 60 * 1000;

const remoteIssue = z.object({
  body: z.string().nullable(),
  created_at: z.string(),
  html_url: z.string(),
  id: z.number(),
  labels: z.array(z.object({ name: z.string() })),
  number: z.number(),
  state: z.enum(["open", "closed"]),
  title: z.string(),
  updated_at: z.string(),
});

const listedIssues = z.array(
  remoteIssue.extend({ pull_request: z.unknown().optional() })
);

export type RemoteIssue = z.infer<typeof remoteIssue>;

export interface Repository {
  fullName: string;
  token: string;
}

const issuesUrl = ({ fullName }: Repository) =>
  `${GITHUB_API_URL}/repos/${fullName}/issues`;

export async function createIssue(
  repository: Repository,
  issue: { body: string; labels: string[]; title: string }
): Promise<RemoteIssue> {
  const response = await fetch(issuesUrl(repository), {
    body: JSON.stringify(issue),
    headers: githubApiHeaders(repository.token),
    method: "POST",
  });
  if (!response.ok) {
    throw await githubRefusal(response, "creating an issue");
  }
  return remoteIssue.parse(await response.json());
}

/** The issue an earlier run created: Reflet signs each with the request's id. */
export async function findIssueOf(
  repository: Repository,
  feedbackId: Id<"feedback">,
  since: number
): Promise<RemoteIssue | undefined> {
  const query = new URLSearchParams({
    direction: "desc",
    per_page: "100",
    since: new Date(since - CLOCK_SLACK_MS).toISOString(),
    sort: "created",
    state: "all",
  });
  const issues = await fetchAllPages(
    `${issuesUrl(repository)}?${query}`,
    repository.token,
    (page) => listedIssues.parse(page)
  );
  return issues.find(
    (issue) =>
      !issue.pull_request &&
      feedbackIdFromIssueBody(issue.body ?? undefined) === feedbackId
  );
}
