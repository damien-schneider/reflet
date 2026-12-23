"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import type { ReportFact } from "@/features/feedback/request/report/report-facts";

const FIRST_LINES = 3;

function CodeLines({ code }: { code: NonNullable<ReportFact["code"]> }) {
  const [showsAll, setShowsAll] = useState(false);
  const { isError, lines } = code;
  const shown = showsAll ? lines : lines.slice(0, FIRST_LINES);
  const hidden = lines.length - shown.length;
  return (
    <>
      <Text
        as="span"
        className="mt-1 block wrap-anywhere whitespace-pre-wrap"
        mono
        size="caption"
        tone={isError ? "danger" : "muted"}
      >
        {shown.join("\n")}
      </Text>
      {hidden > 0 ? (
        <Button
          className="-ml-2 [--cui-button-padding-inline:0.5rem]"
          onClick={() => setShowsAll(true)}
          size="xs"
          variant="quiet"
        >
          Show {hidden} more
        </Button>
      ) : null}
    </>
  );
}

/** Name and value rows. A repeated name is left out, its value lines up. */
export function ReportFactList({ facts }: { facts: readonly ReportFact[] }) {
  return (
    <dl className="flex flex-col gap-1.5">
      {facts.map(({ code, label, value }) => (
        <div
          className="flex flex-col sm:flex-row"
          key={`${label}:${value}:${code?.lines[0] ?? ""}`}
        >
          <Text as="dt" className="w-26 shrink-0" size="label" tone="muted">
            {label || <span className="sr-only">Also pointed at</span>}
          </Text>
          <Text
            as="dd"
            className="min-w-0 flex-1 wrap-anywhere"
            size="label"
            tone="foreground"
          >
            {value}
            {code ? <CodeLines code={code} /> : null}
          </Text>
        </div>
      ))}
    </dl>
  );
}
