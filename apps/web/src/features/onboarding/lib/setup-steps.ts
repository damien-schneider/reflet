import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

export type Setup = NonNullable<
  FunctionReturnType<typeof api.organizations.first_visit.getSetup>
>;
export type SetupFacts = Setup["steps"];

const SETUP_STEPS = [
  { id: "workspace", label: "Create a workspace" },
  { id: "request", label: "Write down a first request" },
  { id: "portal", label: "Share your portal" },
  { id: "logo", label: "Add your logo" },
  { id: "invite", label: "Invite a teammate" },
  { id: "widget", label: "Put the widget in your app" },
  { id: "release", label: "Publish a release" },
] as const;

export type SetupStepId = (typeof SETUP_STEPS)[number]["id"];

export type SetupStepState = "current" | "done" | "todo";

export interface SetupStep {
  id: SetupStepId;
  label: string;
  state: SetupStepState;
}

/** Nothing is ticked by hand: a step is done when it really happened. */
const isStepDone = (id: SetupStepId, facts: SetupFacts): boolean =>
  ({
    invite: facts.hasInvited,
    logo: facts.hasLogo,
    portal: facts.isPublic,
    release: facts.firstRelease !== null,
    request: facts.firstRequest !== null,
    widget: facts.widgetSeen,
    workspace: true,
  })[id];

/** The steps in order. The first one still open is the one to do now. */
export const setupSteps = (facts: SetupFacts): SetupStep[] => {
  const current = SETUP_STEPS.find(({ id }) => !isStepDone(id, facts))?.id;
  return SETUP_STEPS.map(({ id, label }) => {
    const openState = id === current ? "current" : "todo";
    return {
      id,
      label,
      state: isStepDone(id, facts) ? "done" : openState,
    };
  });
};

export const countDone = (steps: readonly SetupStep[]): number =>
  steps.filter(({ state }) => state === "done").length;

export const currentStepId = (
  steps: readonly SetupStep[]
): SetupStepId | undefined =>
  steps.find(({ state }) => state === "current")?.id;

export const setupHref = (slug: string): string => `/dashboard/${slug}/start`;
