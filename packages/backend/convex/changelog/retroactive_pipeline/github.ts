import { z } from "zod";
import {
  GITHUB_API_URL,
  githubApiHeaders,
} from "../../integrations/github/github_constants";
import type { GitTag } from "../source";
import { MAX_SOURCE_COMMITS, MAX_SOURCE_FILES } from "../source";
import type { ReleaseCommit, ReleaseFile } from "../tableFields";

export const MAX_GROUPS = 50;
export const TAG_PAIRS_PER_BATCH = 10;

const githubTagSchema = z.object({
  commit: z.object({ sha: z.string() }),
  name: z.string(),
});

export const githubCommitSchema = z.object({
  /** The GitHub account: null or empty when the email matches nobody. */
  author: z.object({ login: z.string().optional() }).nullish(),
  commit: z.object({
    author: z.object({ date: z.string(), name: z.string() }),
    message: z.string(),
  }),
  parents: z.array(z.object({ sha: z.string() })),
  sha: z.string(),
});

export type GitHubCommit = z.infer<typeof githubCommitSchema>;

const compareResponseSchema = z.object({
  commits: z.array(githubCommitSchema),
  files: z
    .array(
      z.object({
        additions: z.number(),
        deletions: z.number(),
        filename: z.string(),
        status: z.string(),
      })
    )
    .optional(),
  total_commits: z.number(),
});

export interface CommitWindow {
  commits: ReleaseCommit[];
  files: ReleaseFile[];
  totalCommits: number;
}

const QUERY_STRING_REGEX = /\?.*/;

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown error";
}

export function formatCommit(commit: GitHubCommit): ReleaseCommit {
  return {
    author: commit.author?.login ?? commit.commit.author.name,
    date: commit.commit.author.date,
    fullMessage: commit.commit.message,
    message: commit.commit.message.split("\n")[0] ?? "",
    sha: commit.sha,
  };
}

export function formatNonMergeCommitsNewestFirst(
  oldestFirst: GitHubCommit[]
): ReleaseCommit[] {
  return oldestFirst
    .filter((commit) => commit.parents.length <= 1)
    .reverse()
    .map(formatCommit);
}

/** A GitHub answer that does not match `schema` is an error, not bad data. */
export async function fetchGitHub<T>(
  url: string,
  token: string,
  schema: z.ZodType<T>
): Promise<{ data: T; linkHeader: string | null }> {
  const response = await fetch(url, { headers: githubApiHeaders(token) });

  if (!response.ok) {
    let errorBody = "";
    try {
      errorBody = await response.text();
    } catch {
      // body unreadable — status alone still identifies the failure
    }
    throw new Error(
      `GitHub API ${response.status} ${response.statusText} for ${url.replace(QUERY_STRING_REGEX, "")}: ${errorBody.slice(0, 300)}`
    );
  }

  const parsed = schema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error(
      `GitHub sent an unexpected answer for ${url.replace(QUERY_STRING_REGEX, "")}: ${z.prettifyError(parsed.error).slice(0, 300)}`
    );
  }
  return { data: parsed.data, linkHeader: response.headers.get("Link") };
}

export async function fetchAllTags(
  token: string,
  repoFullName: string
): Promise<GitTag[]> {
  const allTags: GitTag[] = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const url = `${GITHUB_API_URL}/repos/${repoFullName}/tags?per_page=100&page=${page}`;
    const { data: tags, linkHeader } = await fetchGitHub(
      url,
      token,
      z.array(githubTagSchema)
    );

    for (const tag of tags) {
      allTags.push({ name: tag.name, sha: tag.commit.sha });
    }

    hasMore = linkHeader?.includes('rel="next"') ?? false;
    page++;
  }

  return allTags;
}

export async function fetchComparedCommits({
  baseRef,
  headSha,
  repoFullName,
  token,
}: {
  baseRef: string;
  headSha: string;
  repoFullName: string;
  token: string;
}): Promise<CommitWindow> {
  const compareUrl = `${GITHUB_API_URL}/repos/${repoFullName}/compare/${encodeURIComponent(baseRef)}...${headSha}?per_page=${MAX_SOURCE_COMMITS}`;
  const { data: firstPage } = await fetchGitHub(
    `${compareUrl}&page=1`,
    token,
    compareResponseSchema
  );
  const lastPage = Math.ceil(firstPage.total_commits / MAX_SOURCE_COMMITS);
  let oldestFirst = firstPage.commits;
  if (lastPage > 1) {
    const tailPages = await Promise.all(
      [lastPage - 1, lastPage].map(async (page) =>
        page === 1
          ? firstPage.commits
          : (
              await fetchGitHub(
                `${compareUrl}&page=${page}`,
                token,
                compareResponseSchema
              )
            ).data.commits
      )
    );
    oldestFirst = tailPages.flat();
  }
  return {
    commits: formatNonMergeCommitsNewestFirst(
      oldestFirst.slice(-MAX_SOURCE_COMMITS)
    ),
    files: (firstPage.files ?? [])
      .slice(0, MAX_SOURCE_FILES)
      .map(({ additions, deletions, filename, status }) => ({
        additions,
        deletions,
        filename,
        status,
      })),
    totalCommits: firstPage.total_commits,
  };
}

export async function githubBranchExists(
  token: string,
  repoFullName: string,
  branch: string
): Promise<boolean> {
  const response = await fetch(
    `${GITHUB_API_URL}/repos/${repoFullName}/branches/${encodeURIComponent(branch)}`,
    { headers: githubApiHeaders(token) }
  );
  if (response.status === 404) {
    return false;
  }
  if (!response.ok) {
    throw new Error(
      `GitHub API ${response.status} ${response.statusText} while checking branch ${branch}`
    );
  }
  return true;
}
