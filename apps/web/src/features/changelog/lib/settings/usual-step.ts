import type {
  VersionIncrement,
  VersionStep,
} from "@/features/changelog/lib/editor/versions";
import { VERSION_INCREMENTS } from "@/features/changelog/lib/editor/versions";

const WHAT_IT_HAS: Record<VersionIncrement, string> = {
  major: "Big changes",
  minor: "New features",
  patch: "Fixes",
};

/** "Fixes, 4.1.1", "New features, 4.2", "Big changes, 5.0". */
export const usualSteps = (
  steps: readonly VersionStep[]
): { label: string; value: VersionIncrement }[] =>
  VERSION_INCREMENTS.map((increment) => {
    const step = steps.find((candidate) => candidate.increment === increment);
    const has = WHAT_IT_HAS[increment];
    return {
      label: step ? `${has}, ${step.version}` : has,
      value: increment,
    };
  });
