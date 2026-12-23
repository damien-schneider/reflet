import { expect, test } from "vitest";
import type { GroupMapValue } from "../grouping";
import { newestGroups } from "../grouping";

const commit = {
  author: "dev",
  date: "2026-01-01T00:00:00Z",
  fullMessage: "feat: search",
  message: "feat: search",
  sha: "a".repeat(40),
};

const group = (
  id: string,
  dateTo: number,
  commitCount = 1
): [string, GroupMapValue] => [
  id,
  {
    commits: Array.from({ length: commitCount }, () => commit),
    dateFrom: 0,
    dateTo,
  },
];

test("the newest groups are written first, and the oldest are left out", () => {
  const groups = newestGroups(
    [group("old", 1), group("new", 3, 2), group("middle", 2)],
    [],
    2
  );

  expect(groups.map(({ commitCount, id }) => [id, commitCount])).toEqual([
    ["new", 2],
    ["middle", 1],
  ]);
});

test("only a group named after a tag becomes a version", () => {
  const groups = newestGroups(
    [group("v1.0.0", 2), group("2026-W01", 1)],
    [{ name: "v1.0.0", sha: "a" }],
    10
  );

  expect(groups.map((entry) => entry.version)).toEqual(["v1.0.0", undefined]);
});
