"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/copy-button";
import { formatServerDate } from "@/components/list/relative-age-format";
import type { ResponseDetail } from "@/features/surveys/lib/responses/response-types";
import { safePageHref } from "@/features/surveys/lib/responses/response-words";
import { useMinute } from "@/hooks/use-minute";
import { fullMomentLabel } from "@/lib/moment-label";

function Fact({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="contents">
      <Text as="dt" size="label" tone="muted">
        {label}
      </Text>
      <Text
        as="dd"
        className="flex min-w-0 items-center wrap-anywhere"
        size="label"
      >
        {children}
      </Text>
    </div>
  );
}

function PageFact({ pageUrl }: { pageUrl: string }) {
  const href = safePageHref(pageUrl);
  return href ? (
    <a
      className="underline decoration-(--line) underline-offset-4"
      href={href}
      rel="noopener noreferrer"
      target="_blank"
    >
      {pageUrl}
    </a>
  ) : (
    pageUrl
  );
}

/** When, where and who, for the times it matters. */
export function ResponseFacts({ response }: { response: ResponseDetail }) {
  const isServer = useMinute() === null;
  const dateWords = isServer ? formatServerDate : fullMomentLabel;
  const { channel, completedAt, pageUrl, respondent, startedAt } = response;
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1.5">
      <Fact label="Started">{dateWords(startedAt)}</Fact>
      {completedAt === undefined ? null : (
        <Fact label="Finished">{dateWords(completedAt)}</Fact>
      )}
      <Fact label="Answered">
        {channel === "link" ? "Through the link" : "In your app"}
      </Fact>
      {pageUrl ? (
        <Fact label="Page">
          <PageFact pageUrl={pageUrl} />
        </Fact>
      ) : null}
      {respondent.id ? (
        <Fact label="Person ID">
          <span className="min-w-0 font-mono">{respondent.id}</span>
          <CopyButton label="Copy person ID" size="xs" value={respondent.id} />
        </Fact>
      ) : null}
    </dl>
  );
}
