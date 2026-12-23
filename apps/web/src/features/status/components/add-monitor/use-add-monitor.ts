"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import { useProblems } from "@/components/ui/form/use-problems";
import type { MonitorTest } from "@/features/status/components/add-monitor/use-monitor-test";
import { useMonitorTest } from "@/features/status/components/add-monitor/use-monitor-test";
import type { MonitorDraft } from "@/features/status/lib/health/monitor-draft";
import {
  NEW_MONITOR_DRAFT,
  nameProblemOf,
  newMonitorFromDraft,
  suggestSlowThreshold,
} from "@/features/status/lib/health/monitor-draft";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface AddMonitorOptions {
  onAdded: () => void;
  organizationId: Id<"organizations">;
}

const isGoodAnswer = (test: MonitorTest) =>
  test.state === "answered" && test.result.isUp;

export const hasFailed = (test: MonitorTest): boolean =>
  test.state === "answered" && !test.result.isUp;

/**
 * One button, two steps in one press: the address is asked first, and saved
 * when it answers. When it doesn't, the person decides.
 */
export function useAddMonitor({ onAdded, organizationId }: AddMonitorOptions) {
  const createMonitor = useMutation(api.status.monitors.createMonitor);
  const { run, testOf } = useMonitorTest(organizationId);
  const [draft, setDraft] = useState(NEW_MONITOR_DRAFT);
  const [hasPickedSlow, setHasPickedSlow] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { errors, isReady } = useProblems({
    name: nameProblemOf(draft),
    url: draft.url.trim() ? null : "Enter the address to check.",
  });
  const test = testOf(draft);

  const change = (next: Partial<MonitorDraft>) => {
    if (next.slowAboveMs !== undefined) {
      setHasPickedSlow(true);
    }
    setDraft((current) => ({ ...current, ...next }));
  };

  /** The first answer suggests what "slow" means here, unless it was chosen. */
  const withSlowThreshold = (tested: MonitorTest): MonitorDraft => {
    const measured =
      tested.state === "answered" && tested.result.isUp
        ? tested.result.responseTimeMs
        : null;
    return hasPickedSlow || measured === null
      ? draft
      : { ...draft, slowAboveMs: suggestSlowThreshold(measured) };
  };

  const runTest = async () => {
    const tested = await run(draft);
    setDraft((current) => ({
      ...current,
      slowAboveMs: withSlowThreshold(tested).slowAboveMs,
    }));
    return tested;
  };

  const save = async (toSave: MonitorDraft) => {
    setIsSaving(true);
    try {
      await createMonitor({ ...newMonitorFromDraft(toSave), organizationId });
      setDraft(NEW_MONITOR_DRAFT);
      setHasPickedSlow(false);
      onAdded();
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t add the monitor. Try again.")
      );
    }
    setIsSaving(false);
  };

  const submit = async () => {
    if (isSaving || test.state === "running" || !isReady()) {
      return;
    }
    if (test.state === "answered" || test.state === "unknown") {
      await save(draft);
      return;
    }
    const tested = await runTest();
    if (isGoodAnswer(tested)) {
      await save(withSlowThreshold(tested));
    }
  };

  return { change, draft, errors, isSaving, runTest, submit, test };
}

export type AddMonitorForm = ReturnType<typeof useAddMonitor>;

/** Says what the press will do, so nothing is saved by surprise. */
export const submitWords = ({ isSaving, test }: AddMonitorForm): string => {
  if (isSaving) {
    return "Adding…";
  }
  if (test.state === "running") {
    return "Testing…";
  }
  return hasFailed(test) || test.state === "unknown"
    ? "Add anyway"
    : "Add monitor";
};
