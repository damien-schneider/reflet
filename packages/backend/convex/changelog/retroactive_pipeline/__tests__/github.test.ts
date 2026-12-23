import { afterEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { fetchComparedCommits, fetchGitHub } from "../github";

const rawCommit = (sha: string, parents = 1) => ({
  // GitHub sends an empty object when the email matches no account.
  author: {},
  commit: {
    author: { date: "2026-01-01T00:00:00Z", name: "Dev" },
    message: "feat: search\n\nbody",
  },
  parents: Array.from({ length: parents }, () => ({ sha: "p" })),
  sha,
});

const respondWith = (body: unknown) => {
  const fetchMock = vi.fn(async (_url: string) => Response.json(body));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

test("an answer of another shape fails with the address, without the query", async () => {
  respondWith({ message: "Moved" });

  await expect(
    fetchGitHub(
      "https://api.github.com/repos/acme/app/tags?page=1",
      "token",
      z.array(z.object({ name: z.string() }))
    )
  ).rejects.toThrow(
    "GitHub sent an unexpected answer for https://api.github.com/repos/acme/app/tags:"
  );
});

test("compared commits are newest first, without merges", async () => {
  respondWith({
    commits: [rawCommit("one"), rawCommit("merge", 2), rawCommit("two")],
    total_commits: 3,
  });

  const { commits, files, totalCommits } = await fetchComparedCommits({
    baseRef: "v1.0.0",
    headSha: "two",
    repoFullName: "acme/app",
    token: "token",
  });

  expect(commits.map(({ author, sha }) => [sha, author])).toEqual([
    ["two", "Dev"],
    ["one", "Dev"],
  ]);
  expect(files).toEqual([]);
  expect(totalCommits).toBe(3);
});
