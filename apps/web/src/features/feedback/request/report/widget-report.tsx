"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { useId } from "react";
import { GroupHead } from "@/components/list/group-head";
import { ReportFactList } from "@/features/feedback/request/report/report-fact-list";
import { reportFacts } from "@/features/feedback/request/report/report-facts";
import { ScreenshotGallery } from "@/features/feedback/request/report/screenshot-gallery";
import type { ScreenshotsState } from "@/features/feedback/request/report/use-screenshots";
import type { RequestDetail } from "@/features/feedback/workspace/types";

interface WidgetReportProps {
  request: RequestDetail;
  screenshots: ScreenshotsState;
}

/** What came along with the words. Left out when nothing did. */
export function WidgetReport({ request, screenshots }: WidgetReportProps) {
  const headId = useId();
  const facts = reportFacts(request.context);
  const count = screenshots.screenshots?.length ?? 0;
  if (facts.length === 0 && count === 0 && !screenshots.isUploading) {
    return null;
  }
  const label =
    request.askedFrom === "widget"
      ? "What the widget sent"
      : "What came with it";
  return (
    <section aria-labelledby={headId} className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center gap-x-2">
        <GroupHead
          id={headId}
          label={facts.length > 0 ? label : "Screenshots"}
        />
        <Text as="span" size="label" tone="muted">
          not shown on your portal
        </Text>
      </div>
      <ScreenshotGallery facts={facts} state={screenshots} />
      {facts.length > 0 ? <ReportFactList facts={facts} /> : null}
    </section>
  );
}
