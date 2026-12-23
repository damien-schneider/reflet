"use client";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@ctrl-ui/react/ui/collapsible";
import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import { CaretRight } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type {
  ReleaseCommit,
  ReleasePullRequest,
} from "@reflet/backend/convex/changelog/tableFields";
import { useQuery } from "convex/react";
import { RelativeAge } from "@/components/list/relative-age";
import { commitCountText } from "@/features/changelog/lib/editor/release-notes";

const SHORT_SHA_LENGTH = 7;

const rangeText = (baseRef?: string, headRef?: string): string | null => {
  if (!headRef) {
    return null;
  }
  return baseRef ? `${baseRef} to ${headRef}` : `up to ${headRef}`;
};

function PullRequests({ items }: { items: readonly ReleasePullRequest[] }) {
  return items.length === 0 ? null : (
    <ul aria-label="Pull requests" className="flex flex-col gap-2">
      {items.map(({ number, title, url }) => (
        <li className="flex min-w-0 gap-2" key={number}>
          <Text className="shrink-0" numeric size="label" tone="muted">
            #{number}
          </Text>
          <Text className="min-w-0 truncate" size="label" title={title}>
            <TextLink href={url} rel="noopener noreferrer" target="_blank">
              {title}
            </TextLink>
          </Text>
        </li>
      ))}
    </ul>
  );
}

function Commits({ items }: { items: readonly ReleaseCommit[] }) {
  return (
    <ul aria-label="Commits" className="flex flex-col gap-2">
      {items.map(({ author, date, fullMessage, message, sha }) => (
        <li className="flex min-w-0 items-baseline gap-3" key={sha}>
          <Text className="shrink-0" mono size="caption" tone="muted">
            {sha.slice(0, SHORT_SHA_LENGTH)}
          </Text>
          <Text
            className="min-w-0 flex-1 truncate"
            size="label"
            title={fullMessage}
          >
            {message}
          </Text>
          <Text
            className="max-w-32 shrink-0 truncate max-sm:hidden"
            size="label"
            tone="muted"
          >
            {author}
          </Text>
          <RelativeAge at={Date.parse(date)} className="shrink-0" />
        </li>
      ))}
    </ul>
  );
}

/** What the notes were written from, folded away under the text. */
export function CommitList({ releaseId }: { releaseId: Id<"releases"> }) {
  const snapshot = useQuery(api.changelog.release_commits.getReleaseCommits, {
    releaseId,
  });
  if (!snapshot || snapshot.commits.length === 0) {
    return null;
  }
  const { baseRef, commits, headRef, maintainerNotes } = snapshot;
  const range = rangeText(baseRef, headRef);

  return (
    <Collapsible className="mt-10">
      <CollapsibleTrigger className="group">
        <CaretRight
          aria-hidden="true"
          className="text-muted-foreground size-3.5 shrink-0 transition-transform duration-(--duration-fast) group-aria-expanded:rotate-90 motion-reduce:transition-none"
        />
        <Text size="label" tone="muted">
          Written from{" "}
          {commitCountText(
            commits.length,
            snapshot.totalCommits ?? commits.length
          )}
          {range ? `, ${range}` : ""}
        </Text>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="flex flex-col gap-5 pt-3">
          {maintainerNotes ? (
            <div className="text-prose whitespace-pre-wrap">
              <Text as="p" size="label">
                {maintainerNotes}
              </Text>
            </div>
          ) : null}
          <PullRequests items={snapshot.pullRequests ?? []} />
          <Commits items={commits} />
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
