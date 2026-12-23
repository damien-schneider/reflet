"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { EnvelopeSimple } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { TextMenu } from "@/components/list/text-menu";
import { EmptyState } from "@/components/state/empty-state";
import { Notice } from "@/components/state/notice";
import {
  EmailKinds,
  EmailProblems,
} from "@/features/changelog/components/email-report/email-lists";
import { ReleaseResults } from "@/features/changelog/components/email-report/release-results";
import { ChangelogSubpage } from "@/features/changelog/components/releases/changelog-subpage";
import type { Period } from "@/features/changelog/lib/email-report/email-report";
import {
  hasBounceProblem,
  PERIODS,
  percentText,
  periodFrom,
  problemsOf,
  sentReleases,
  statsSentence,
  typeRows,
} from "@/features/changelog/lib/email-report/email-report";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { useProjectContext } from "@/features/project/components/project-context";

const TITLE = PAGE_NAMES["/changelog/email-analytics"];
const PERIOD_PARAM = "days";
const RECENT_EMAILS = 100;
/** What the releases query returns at most. */
const PUBLISHED_RELEASES = 150;

function usePeriod() {
  const pathname = usePathname() ?? "";
  const period = periodFrom(useSearchParams().get(PERIOD_PARAM));
  const setPeriod = (next: Period) =>
    window.history.replaceState(
      null,
      "",
      `${pathname}?${PERIOD_PARAM}=${next}`
    );
  return { period, setPeriod };
}

function useEmailReport(period: Period) {
  const { organizationId } = useProjectContext();
  const args = { days: Number(period), organizationId };
  const stats = useQuery(api.email.analytics.getEmailStats, args);
  const kinds = useQuery(api.email.analytics.getEmailStatsByType, args);
  const recent = useQuery(api.email.analytics.getRecentEmails, {
    limit: RECENT_EMAILS,
    organizationId,
  });
  const releases = useQuery(api.changelog.releases.list.forTeam, {
    organizationId,
    publishedLimit: PUBLISHED_RELEASES,
  });
  return stats && kinds && recent && releases
    ? {
        kinds: typeRows(kinds),
        problems: problemsOf(recent),
        releases: sentReleases(releases.published, period),
        stats,
      }
    : null;
}

type Report = NonNullable<ReturnType<typeof useEmailReport>>;

function ReportBody({ report }: { report: Report }) {
  const { orgSlug } = useProjectContext();
  const { kinds, problems, releases, stats } = report;
  if (stats.total === 0 && releases.length === 0 && problems.length === 0) {
    return (
      <EmptyState
        action={
          <ButtonLink
            render={<Link href={changelogLinks(orgSlug).list} />}
            variant="surface"
          >
            Open your releases
          </ButtonLink>
        }
        description="Publish a release with its email, and you see here who it reached."
        icon={<EnvelopeSimple aria-hidden="true" />}
        title="Nothing went out in this time"
      />
    );
  }
  return (
    <div className="flex flex-col gap-10">
      {hasBounceProblem(stats) ? (
        <Notice tone="limit">
          {percentText(stats.bounceRate)} of your emails came back. If that
          stays above 5%, mail providers may treat your emails as spam. The
          newest addresses are at the end of this page.
        </Notice>
      ) : null}
      <ReleaseResults releases={releases} />
      <EmailKinds rows={kinds} />
      <EmailProblems problems={problems} />
    </div>
  );
}

function AdminReport() {
  const { period, setPeriod } = usePeriod();
  const report = useEmailReport(period);
  return (
    <ChangelogSubpage
      actions={
        <TextMenu
          label="Period"
          onValueChange={setPeriod}
          options={PERIODS}
          value={period}
        />
      }
      summary={report ? statsSentence(report.stats, period) : null}
      title={TITLE}
    >
      {report ? (
        <ReportBody report={report} />
      ) : (
        <ListSkeleton label="Loading the results" shape="table" />
      )}
    </ChangelogSubpage>
  );
}

/** Whom the emails reached. The addresses are for admins. */
export function EmailReportPage() {
  const { isAdmin, orgSlug } = useProjectContext();
  if (isAdmin) {
    return <AdminReport />;
  }
  return (
    <ChangelogSubpage title={TITLE}>
      <Notice
        action={
          <ButtonLink
            render={<Link href={changelogLinks(orgSlug).members} />}
            variant="surface"
          >
            View members
          </ButtonLink>
        }
      >
        Only admins see whom the emails reached. Each release still tells you
        how many were sent and opened.
      </Notice>
    </ChangelogSubpage>
  );
}
