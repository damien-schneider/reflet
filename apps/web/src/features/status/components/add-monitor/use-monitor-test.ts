"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import type { MonitorDraft } from "@/features/status/lib/health/monitor-draft";
import { probeFromDraft } from "@/features/status/lib/health/monitor-draft";
import { convexErrorMessage } from "@/lib/convex-error-message";

type ProbeResult = NonNullable<
  FunctionReturnType<typeof api.status.monitorTest.testMonitor>
>;

export type MonitorTest =
  | { state: "answered"; result: ProbeResult }
  | { message: string; state: "refused" }
  | { state: "idle" }
  | { state: "running" }
  /** Reflet could not look the address up; that says nothing about it. */
  | { state: "unknown" };

const IDLE: MonitorTest = { state: "idle" };

const testFrom = (result: ProbeResult | null): MonitorTest =>
  result ? { result, state: "answered" } : { state: "unknown" };

/** What was asked, so an answer to an older question is never shown. */
const keyOf = (draft: MonitorDraft) => JSON.stringify(probeFromDraft(draft));

export const asksTheSame = (a: MonitorDraft, b: MonitorDraft): boolean =>
  keyOf(a) === keyOf(b);

/** Asks the address once, from the same place the real checks run. */
export function useMonitorTest(organizationId: Id<"organizations">) {
  const testMonitor = useAction(api.status.monitorTest.testMonitor);
  const [latest, setLatest] = useState({ key: "", test: IDLE });

  const run = async (draft: MonitorDraft): Promise<MonitorTest> => {
    const key = keyOf(draft);
    const settle = (test: MonitorTest) => {
      setLatest((current) => (current.key === key ? { key, test } : current));
      return test;
    };
    setLatest({ key, test: { state: "running" } });
    try {
      const result = await testMonitor({
        ...probeFromDraft(draft),
        organizationId,
      });
      return settle(testFrom(result));
    } catch (error) {
      return settle({
        message: convexErrorMessage(
          error,
          "Couldn’t test the address. Try again."
        ),
        state: "refused",
      });
    }
  };

  return {
    run,
    testOf: (draft: MonitorDraft): MonitorTest =>
      latest.key === keyOf(draft) ? latest.test : IDLE,
  };
}
