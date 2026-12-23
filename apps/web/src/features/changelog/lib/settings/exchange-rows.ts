import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { isPushRefused } from "@reflet/backend/convex/integrations/github/release_sync_state";
import type { FunctionReturnType } from "convex/server";
import { countOf } from "@/lib/count-words";

export type ReleaseExchange = FunctionReturnType<
  typeof api.integrations.github.queries.getReleaseSyncStatus
>;

interface RowText {
  /** The button, e.g. "Bring in". */
  action: string;
  isUnderway: boolean;
  title: string;
  /** Under the title: the version, and which side has it. */
  where: string;
}

export type ExchangeRow =
  | (RowText & { id: Id<"githubReleases">; kind: "github" })
  | (RowText & { id: Id<"releases">; kind: "reflet" });

const pushProblem = (
  release: ReleaseExchange["refletOnly"][number]
): string | null => {
  if (release.githubPushStatus !== "failed") {
    return null;
  }
  return isPushRefused(release)
    ? "Reflet may not write releases in this repository"
    : "GitHub did not take it";
};

const joined = (parts: (string | null | undefined)[]): string =>
  parts.filter(Boolean).join(" · ");

/** What is missing on one of the two sides, newest first. */
export function exchangeRows({
  githubOnly,
  refletOnly,
}: ReleaseExchange): ExchangeRow[] {
  const fromGithub = githubOnly.map((release) => {
    const title = release.name || release.tagName;
    return {
      at: release.publishedAt ?? release.createdAt,
      row: {
        action: "Bring in",
        id: release._id,
        isUnderway: false,
        kind: "github" as const,
        title,
        where: joined([
          title === release.tagName ? null : release.tagName,
          "Only on GitHub",
        ]),
      },
    };
  });
  const fromReflet = refletOnly.map((release) => {
    const problem = pushProblem(release);
    return {
      at: release.publishedAt ?? 0,
      row: {
        action: problem ? "Try again" : "Create on GitHub",
        id: release._id,
        isUnderway: release.githubPushStatus === "pending",
        kind: "reflet" as const,
        title: release.title,
        where: joined([release.version, problem ?? "Only here"]),
      },
    };
  });
  return [...fromGithub, ...fromReflet]
    .toSorted((a, b) => b.at - a.at)
    .map(({ row }) => row);
}

export const sameOnBothSides = (count: number): string => {
  if (count === 0) {
    return "No release is on both sides yet.";
  }
  return `${countOf(count, "release is", "releases are")} on both sides.`;
};
