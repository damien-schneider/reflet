import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionArgs } from "convex/server";

type ChangelogSettings = NonNullable<
  FunctionArgs<typeof api.organizations.mutations.update>["changelogSettings"]
>;

/** Where a release begins its life. */
export type ReleaseStart = "by_hand" | "commits" | "github";

/** What the setup is about to save. */
export interface SetupPlan {
  /** Releases published on GitHub come in by themselves. */
  bringsIn: boolean;
  settings: ChangelogSettings;
  start: ReleaseStart;
}

interface StartOption {
  how: string;
  label: string;
  value: ReleaseStart;
}

export const START_OPTIONS: readonly StartOption[] = [
  {
    how: "You start a release, Reflet writes the notes from your commits, and you edit them before they go out.",
    label: "In Reflet, from your commits",
    value: "commits",
  },
  {
    how: "release-please, Changesets or semantic-release publishes there, and Reflet brings it in.",
    label: "On GitHub, with a release tool",
    value: "github",
  },
  {
    how: "You write every release yourself. GitHub is optional.",
    label: "By hand",
    value: "by_hand",
  },
];

/** release-please tags "v1.2.3", so Reflet has to count the same way. */
const RELEASE_PLEASE_PREFIX = "v";

const DEFAULTS: Record<ReleaseStart, Omit<SetupPlan, "start">> = {
  by_hand: {
    bringsIn: false,
    settings: { autoPublishImported: false, pushToGithubOnPublish: false },
  },
  commits: {
    bringsIn: false,
    settings: { autoPublishImported: true, pushToGithubOnPublish: true },
  },
  github: {
    bringsIn: true,
    settings: {
      autoPublishImported: false,
      pushToGithubOnPublish: false,
      versionPrefix: RELEASE_PLEASE_PREFIX,
    },
  },
};

/** What fits that start. The branch and the way of counting stay. */
export const planFor = (
  start: ReleaseStart,
  settings: ChangelogSettings | undefined
): SetupPlan => ({
  bringsIn: DEFAULTS[start].bringsIn,
  settings: { ...settings, ...DEFAULTS[start].settings },
  start,
});

export type SetupStep = "details" | "repository" | "start";

const STEP_TITLES: Record<SetupStep, string> = {
  details: "How it works from here",
  repository: "Add this to your repository",
  start: "Where do your releases start?",
};

/** Only a release tool needs a file in the repository. */
export const setupSteps = ({
  start,
}: Pick<SetupPlan, "start">): readonly {
  id: SetupStep;
  title: string;
}[] => {
  const steps: SetupStep[] =
    start === "github"
      ? ["start", "details", "repository"]
      : ["start", "details"];
  return steps.map((id) => ({ id, title: STEP_TITLES[id] }));
};
