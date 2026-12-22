"use client";

import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { EmailCountdown } from "@/features/changelog/components/releases/email-countdown";
import type { ReleaseReport as Report } from "@/features/changelog/lib/editor/report";
import {
  emptyReport,
  reportLines,
} from "@/features/changelog/lib/editor/report";
import { countText } from "@/lib/count-words";
import { nearMomentLabel } from "@/lib/moment-label";

const HEADING_ID = "release-report";

function ReportBody({ report }: { report: Report }) {
  const lines = reportLines(report);
  if (lines.length === 0) {
    return (
      <Text as="p" size="label" tone="muted">
        {emptyReport(report)}
      </Text>
    );
  }
  return (
    <>
      <dl className="flex flex-col gap-1.5">
        {lines.map(({ count, label, share }) => (
          <div className="flex items-baseline gap-2" key={label}>
            <Text as="dt" className="w-26 shrink-0" size="label" tone="muted">
              {label}
            </Text>
            <dd className="flex items-baseline gap-2">
              <Text numeric weight="semibold">
                {countText(count)}
                {report.isPartial ? "+" : ""}
              </Text>
              {share === undefined ? null : (
                <Text numeric size="caption" tone="muted">
                  {share}%
                </Text>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {report.notifiedAt === null ? null : (
        <Text as="p" size="caption" tone="muted">
          The emails left on {nearMomentLabel(report.notifiedAt)}. They only
          leave once, so a change to the text does not send them again.
        </Text>
      )}
    </>
  );
}

interface ReleaseReportProps {
  onUndo: () => void;
  release: Doc<"releases">;
}

/** Who got the news, once it is out. */
export function ReleaseReport({ onUndo, release }: ReleaseReportProps) {
  const report = useQuery(api.changelog.announcements.queries.getReport, {
    releaseId: release._id,
  });
  const body = report ? (
    <ReportBody report={report} />
  ) : (
    <Skeleton aria-label="Loading the report" className="h-16 w-full" />
  );

  return (
    <section aria-labelledby={HEADING_ID} className="flex flex-col gap-3">
      <Text as="p" id={HEADING_ID} size="caption" tone="muted" weight="medium">
        Email
      </Text>
      {release.announcesAt === undefined ? (
        body
      ) : (
        <EmailCountdown
          fallback={body}
          onUndo={onUndo}
          until={release.announcesAt}
        />
      )}
    </section>
  );
}
