"use client";

import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useRef, useState } from "react";
import { useProblems } from "@/components/ui/form/use-problems";
import type { MonitorTest } from "@/features/status/components/add-monitor/use-monitor-test";
import {
  asksTheSame,
  useMonitorTest,
} from "@/features/status/components/add-monitor/use-monitor-test";
import { useSaveMonitor } from "@/features/status/components/add-monitor/use-save-monitor";
import type { MonitorDraft } from "@/features/status/lib/health/monitor-draft";
import {
  NEW_MONITOR_DRAFT,
  nameProblemOf,
  suggestSlowThreshold,
} from "@/features/status/lib/health/monitor-draft";
import { useLeaveSignal } from "@/hooks/use-leave-signal";

interface AddMonitorOptions {
  /** Whether the dialog around it is open. */
  isOpen?: boolean;
  onAdded: () => void;
  organizationId: Id<"organizations">;
}

export const hasFailed = (test: MonitorTest): boolean =>
  test.state === "answered" && !test.result.isUp;

/** The form as it is now, also for whoever waited for an answer meanwhile. */
function useLiveDraft() {
  const [draft, setDraft] = useState(NEW_MONITOR_DRAFT);
  const latestRef = useRef(draft);
  const write = (next: MonitorDraft) => {
    latestRef.current = next;
    setDraft(next);
  };
  return { draft, readDraft: () => latestRef.current, write };
}

/**
 * One button, two steps in one press: the address is asked first, and saved
 * when it answers. When it doesn't, the person decides. Whoever leaves before
 * the answer adds nothing.
 */
export function useAddMonitor({
  isOpen,
  onAdded,
  organizationId,
}: AddMonitorOptions) {
  const leaveSignal = useLeaveSignal(isOpen);
  const { isSaving, save } = useSaveMonitor(organizationId);
  const { run, testOf } = useMonitorTest(organizationId);
  const { draft, readDraft, write } = useLiveDraft();
  const hasPickedSlowRef = useRef(false);
  const { errors, isReady } = useProblems({
    name: nameProblemOf(draft),
    url: draft.url.trim() ? null : "Enter the address to check.",
  });
  const test = testOf(draft);

  const change = (next: Partial<MonitorDraft>) => {
    if (next.slowAboveMs !== undefined) {
      hasPickedSlowRef.current = true;
    }
    write({ ...readDraft(), ...next });
  };

  /** Whether the address answered well, and is still the one in the form. */
  const runTest = async (): Promise<boolean> => {
    const tested = await run(draft);
    const isGood =
      asksTheSame(draft, readDraft()) &&
      tested.state === "answered" &&
      tested.result.isUp;
    if (!isGood) {
      return false;
    }
    // The first answer suggests what "slow" means here, unless it was chosen.
    const { responseTimeMs } = tested.result;
    if (!hasPickedSlowRef.current && responseTimeMs !== null) {
      write({
        ...readDraft(),
        slowAboveMs: suggestSlowThreshold(responseTimeMs),
      });
    }
    return true;
  };

  const add = async () => {
    if (await save(readDraft)) {
      write(NEW_MONITOR_DRAFT);
      hasPickedSlowRef.current = false;
      onAdded();
    }
  };

  const submit = async () => {
    if (isSaving || test.state === "running" || !isReady()) {
      return;
    }
    if (test.state === "answered" || test.state === "unknown") {
      await add();
      return;
    }
    const signal = leaveSignal();
    const isGood = await runTest();
    if (isGood && !signal.aborted && nameProblemOf(readDraft()) === null) {
      await add();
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
