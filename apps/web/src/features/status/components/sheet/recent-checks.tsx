"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ListSkeleton } from "@/components/list/list-skeleton";
import {
  formatLatency,
  formatUtcDay,
  formatUtcRange,
  formatUtcTime,
} from "@/components/status/uptime/uptime-format";
import type { MonitorId } from "@/features/status/lib/health/health-types";

type RecentCheck = FunctionReturnType<
  typeof api.status.monitors.listRecentChecks
>[number];

export interface CheckRun {
  checks: RecentCheck[];
  outcome: string;
}

const outcomeOf = (check: RecentCheck): string => {
  if (check.isUp) {
    return check.isSlow ? "Slow" : "Answered";
  }
  return check.failureReason ?? "No response";
};

/** Neighbours that ended the same way are one line: nobody reads twenty "Answered". */
export const toCheckRuns = (checks: readonly RecentCheck[]): CheckRun[] => {
  const runs: CheckRun[] = [];
  for (const check of checks) {
    const outcome = outcomeOf(check);
    const last = runs.at(-1);
    if (last?.outcome === outcome) {
      last.checks.push(check);
    } else {
      runs.push({ checks: [check], outcome });
    }
  }
  return runs;
};

const spanWords = ({ checks }: CheckRun): string => {
  const newest = checks[0];
  const oldest = checks.at(-1);
  if (!(newest && oldest)) {
    return "";
  }
  return checks.length === 1
    ? `${formatUtcDay(newest.checkedAt)}, ${formatUtcTime(newest.checkedAt)} UTC`
    : formatUtcRange(oldest.checkedAt, newest.checkedAt);
};

const averageOf = ({ checks }: CheckRun): string | null => {
  const times = checks.flatMap((check) => check.responseTimeMs ?? []);
  return times.length === 0
    ? null
    : formatLatency(times.reduce((sum, ms) => sum + ms, 0) / times.length);
};

function CheckRunRow({ run }: { run: CheckRun }) {
  const [newest] = run.checks;
  const isUp = newest?.isUp ?? true;
  const isSlow = isUp && run.outcome === "Slow";
  const count = run.checks.length;
  return (
    <li className="flex items-baseline gap-3 py-2">
      <span
        aria-hidden="true"
        className={cn(
          "h-3 w-1 shrink-0 self-center rounded-full",
          isUp ? "bg-olive-soft" : "bg-down",
          isSlow && "bg-slow"
        )}
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <Text
          as="span"
          className="[overflow-wrap:anywhere]"
          size="label"
          tone={isUp ? "foreground" : "danger"}
          weight="medium"
        >
          {run.outcome}
        </Text>
        <Text as="span" numeric size="caption" tone="muted">
          {spanWords(run)}
          {count > 1 ? `, ${count} checks` : null}
          {newest?.underMaintenance ? ", during maintenance" : null}
        </Text>
      </span>
      <Text as="span" numeric size="label" tone="muted">
        {averageOf(run)}
      </Text>
    </li>
  );
}

const RECENT_LIMIT = 50;

/** What the last checks said, and why they failed. */
export function RecentChecks({ monitorId }: { monitorId: MonitorId }) {
  const checks = useQuery(api.status.monitors.listRecentChecks, {
    limit: RECENT_LIMIT,
    monitorId,
  });
  if (checks === undefined) {
    return (
      <ListSkeleton label="Loading the last checks" rows={3} shape="table" />
    );
  }
  if (checks.length === 0) {
    return (
      <Text as="p" size="label" tone="muted">
        Nothing in the last two days. Single checks are kept that long.
      </Text>
    );
  }
  return (
    <ul className="divide-line flex flex-col divide-y">
      {toCheckRuns(checks).map((run) => (
        <CheckRunRow key={run.checks[0]?._id} run={run} />
      ))}
    </ul>
  );
}
