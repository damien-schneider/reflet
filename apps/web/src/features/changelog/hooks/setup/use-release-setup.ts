"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { useState } from "react";
import type { ChangelogSettings } from "@/features/changelog/hooks/settings/use-changelog-settings";
import type {
  ReleaseStart,
  SetupPlan,
} from "@/features/changelog/lib/setup/setup-plan";
import { planFor, setupSteps } from "@/features/changelog/lib/setup/setup-plan";
import type { useReleaseSync } from "@/features/github/hooks/use-release-sync";
import { withPending } from "@/lib/with-pending";

interface UseReleaseSetupOptions {
  /** Undefined without a repository: nothing can come in then. */
  bringIn: ReturnType<typeof useReleaseSync>["setAutomatic"] | undefined;
  onDone: () => void;
  onSave: (settings: ChangelogSettings) => Promise<boolean>;
  settings: ChangelogSettings | undefined;
}

/** The plan while somebody walks through the steps. Nothing is saved before the end. */
export function useReleaseSetup({
  bringIn,
  onDone,
  onSave,
  settings,
}: UseReleaseSetupOptions) {
  const [draft, setDraft] = useState<SetupPlan | null>(null);
  const [index, setIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const plan = draft ?? planFor("commits", settings);
  const steps = setupSteps(plan);
  const isLast = index === steps.length - 1;

  const finish = () =>
    withPending(setIsSaving, async () => {
      const isSaved = await onSave(plan.settings);
      const isInStep = isSaved && (!bringIn || (await bringIn(plan.bringsIn)));
      if (isInStep) {
        toast.success("Your releases are set up.");
        onDone();
      }
    });

  return {
    back: index === 0 ? undefined : () => setIndex(index - 1),
    change: (changes: Partial<Pick<SetupPlan, "bringsIn">>) =>
      setDraft({ ...plan, ...changes }),
    changeSettings: (changes: ChangelogSettings) =>
      setDraft({ ...plan, settings: { ...plan.settings, ...changes } }),
    choose: (start: ReleaseStart) => setDraft(planFor(start, settings)),
    index,
    isLast,
    isSaving,
    next: isLast ? finish : () => setIndex(index + 1),
    plan,
    step: steps[index],
    stepCount: steps.length,
  };
}
