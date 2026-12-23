"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { RowCard, RowCell, RowTitle } from "@/components/list/rows/row-card";
import { SectionHead } from "@/components/page/section/section-head";
import { releaseNumbers } from "@/features/changelog/lib/email-report/email-report";
import type { ReleaseRow } from "@/features/changelog/lib/releases/release-copy";
import { releaseName } from "@/features/changelog/lib/releases/release-copy";
import { editReleaseHref } from "@/features/changelog/lib/releases/release-links";
import { useProjectContext } from "@/features/project/components/project-context";
import { dayLabel } from "@/lib/moment-label";

const PAGE_SIZE = 10;

const COLUMNS = ["Release", "Sent", "Arrived", "Opened"] as const;

const GRID = "grid grid-cols-3 md:grid-cols-[minmax(0,1fr)_6rem_6rem_6rem]";

/** On a phone the numbers stand under the title, each with its name. */
function Figure({ name, value }: { name: string; value: string | undefined }) {
  return (
    <RowCell className="max-md:gap-1.5" label={name}>
      <Text aria-hidden="true" className="md:hidden" size="label" tone="muted">
        {name}
      </Text>
      <Text numeric size="label">
        {value ?? "…"}
      </Text>
    </RowCell>
  );
}

function ReleaseResult({ release }: { release: ReleaseRow }) {
  const { orgSlug } = useProjectContext();
  const report = useQuery(api.changelog.announcements.queries.getReport, {
    releaseId: release.id,
  });
  const numbers = report ? releaseNumbers(report) : undefined;
  const sub = [
    release.version,
    release.publishedAt === undefined ? null : dayLabel(release.publishedAt),
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <li
      className={cn(
        "hover:bg-hover relative items-center gap-x-4 gap-y-1.5 px-4 py-3 transition-colors duration-(--duration-fast)",
        GRID
      )}
    >
      <Link
        className="focus-visible:after:outline-ring min-w-0 outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 max-md:col-span-3"
        href={editReleaseHref(orgSlug, release.id)}
      >
        <RowTitle sub={sub} title={releaseName(release.title)} />
      </Link>
      <Figure name="Sent" value={numbers?.sent} />
      <Figure name="Arrived" value={numbers?.arrived} />
      <Figure name="Opened" value={numbers?.opened} />
    </li>
  );
}

/** What became of the emails of every release, the newest first. */
export function ReleaseResults({
  releases,
}: {
  releases: readonly ReleaseRow[];
}) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  if (releases.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="release-results" className="flex flex-col gap-4">
      <SectionHead id="release-results" title="Release by release" />
      <RowCard head={{ columns: COLUMNS, gridClass: GRID }} label="Releases">
        {releases.slice(0, limit).map((release) => (
          <ReleaseResult key={release.id} release={release} />
        ))}
      </RowCard>
      {releases.length > limit ? (
        <Button
          className="self-start"
          onClick={() => setLimit(limit + PAGE_SIZE)}
          variant="surface"
        >
          Show more
        </Button>
      ) : null}
    </section>
  );
}
