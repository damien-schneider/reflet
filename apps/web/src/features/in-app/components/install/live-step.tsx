"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowUpRight, CheckCircle } from "@phosphor-icons/react";
import Link from "next/link";
import { RefusedHostNotice } from "@/features/in-app/components/install/refused-host-notice";
import type { InstallStatus } from "@/features/in-app/lib/install-state";
import { seenLabel } from "@/features/in-app/lib/install-state";
import { useProjectContext } from "@/features/project/components/project-context";
import { useMinute } from "@/hooks/use-minute";

function WaitingDot() {
  return (
    <span className="relative flex size-4 shrink-0 items-center justify-center">
      <span
        aria-hidden="true"
        className="bg-ochre-soft absolute inset-0 rounded-full motion-safe:animate-pulse"
      />
      <span
        aria-hidden="true"
        className="bg-ochre relative size-2 rounded-full"
      />
    </span>
  );
}

interface StatusLine {
  isLive: boolean;
  text: string;
}

function statusLine(status: InstallStatus | null, now: number): StatusLine {
  if (status?.firstReport) {
    const { hasScreenshot, host } = status.firstReport;
    const place = host ? ` from ${host}` : "";
    return {
      isLive: true,
      text: `First report received${place}${hasScreenshot ? ", with a screenshot" : ""}`,
    };
  }
  if (status?.lastSeen) {
    const { at, host } = status.lastSeen;
    return {
      isLive: true,
      text: `Connected: ${host}, seen ${seenLabel(at, now)}`,
    };
  }
  return { isLive: false, text: "Waiting for the first report from your app" };
}

/** Fills in by itself while the reader tries the widget in another tab. */
export function LiveStep({ status }: { status: InstallStatus | null }) {
  const { orgSlug } = useProjectContext();
  const now = useMinute() ?? 0;
  const { isLive, text } = statusLine(status, now);
  const report = status?.firstReport;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div
          aria-live="polite"
          className="flex min-w-0 flex-1 basis-64 items-center gap-3"
        >
          {isLive ? (
            <CheckCircle
              aria-hidden="true"
              className="text-success-text animate-in zoom-in-50 fade-in size-4.5 shrink-0 duration-300 motion-reduce:animate-none"
              weight="fill"
            />
          ) : (
            <WaitingDot />
          )}
          <Text className="wrap-anywhere" size="label">
            {text}
          </Text>
        </div>
        {report ? (
          <ButtonLink
            render={
              <Link
                href={`/dashboard/${orgSlug}/feedback/${report.feedbackId}`}
              />
            }
            variant="surface"
          >
            Open the report
          </ButtonLink>
        ) : (
          <ButtonLink
            render={<Link href="/sdk-demo" rel="noopener" target="_blank" />}
            variant="surface"
          >
            <ArrowUpRight aria-hidden="true" />
            Try it on a demo page
          </ButtonLink>
        )}
      </div>
      {status?.refusedHost ? (
        <RefusedHostNotice host={status.refusedHost.host} />
      ) : null}
    </div>
  );
}
