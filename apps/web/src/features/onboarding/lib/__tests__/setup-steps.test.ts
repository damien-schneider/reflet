import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { describe, expect, it } from "vitest";
import type { SetupFacts } from "@/features/onboarding/lib/setup-steps";
import {
  countDone,
  currentStepId,
  setupSteps,
} from "@/features/onboarding/lib/setup-steps";

const NOTHING_DONE: SetupFacts = {
  firstRelease: null,
  firstRequest: null,
  hasInvited: false,
  hasLogo: false,
  isPublic: false,
  widgetSeen: false,
};

describe("setupSteps", () => {
  it("starts with the workspace done and a first request to write", () => {
    const steps = setupSteps(NOTHING_DONE);
    expect(countDone(steps)).toBe(1);
    expect(currentStepId(steps)).toBe("request");
  });

  it("skips over what is done already, in any order", () => {
    const steps = setupSteps({
      ...NOTHING_DONE,
      firstRequest: { id: "f1" as Id<"feedback">, title: "Exports" },
      hasLogo: true,
      isPublic: true,
    });
    expect(countDone(steps)).toBe(4);
    expect(currentStepId(steps)).toBe("invite");
    expect(steps.map(({ state }) => state)).toEqual([
      "done",
      "done",
      "done",
      "done",
      "current",
      "todo",
      "todo",
    ]);
  });

  it("has nothing left to do once everything happened", () => {
    const steps = setupSteps({
      firstRelease: { id: "r1" as Id<"releases">, title: "Hello" },
      firstRequest: { id: "f1" as Id<"feedback">, title: "Exports" },
      hasInvited: true,
      hasLogo: true,
      isPublic: true,
      widgetSeen: true,
    });
    expect(countDone(steps)).toBe(steps.length);
    expect(currentStepId(steps)).toBeUndefined();
  });
});
