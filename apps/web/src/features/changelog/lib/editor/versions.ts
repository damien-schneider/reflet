import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

export type NextVersions = FunctionReturnType<
  typeof api.changelog.queries.getNextVersion
>;

export type VersionIncrement = NextVersions["defaultIncrement"];

export const VERSION_INCREMENTS = [
  "patch",
  "minor",
  "major",
] as const satisfies readonly VersionIncrement[];

const LEADING_LETTERS = /^\D+/;
const TWO_PARTS = /^\D*\d+\.\d+$/;
const TRAILING_ZERO = /\.0$/;

/** What a workspace without a choice of its own puts before the first number. */
const DEFAULT_PREFIX = "v";

const STEP_LABELS: Record<VersionIncrement, string> = {
  major: "Major",
  minor: "Minor",
  patch: "Patch",
};

export interface VersionStep {
  increment: VersionIncrement;
  /** "Minor" */
  label: string;
  version: string;
}

/** How a workspace counts its releases. */
export interface Numbering {
  /** The last release, e.g. "4.1". */
  current: string | null;
  /** What goes before the number: chosen, or read off the last release. */
  prefix: string;
  /** "4.1.1", "4.2" and "5.0". Empty until it is known. */
  steps: VersionStep[];
  /** What a new release starts with. Empty when Reflet does not count. */
  suggested: string;
}

/** After "4.1" comes "4.2", not "v4.2.0": the next one is written like the last. */
export const numberingOf = (
  versions: NextVersions | undefined,
  chosenPrefix: string | undefined
): Numbering => {
  const current = versions?.current ?? null;
  const lastPrefix =
    current === null
      ? DEFAULT_PREFIX
      : (LEADING_LETTERS.exec(current)?.[0] ?? "");
  const prefix = chosenPrefix ?? lastPrefix;
  const isShort = current !== null && TWO_PARTS.test(current);
  const steps = VERSION_INCREMENTS.flatMap((increment) => {
    const bare = versions?.[increment]?.replace(LEADING_LETTERS, "");
    return bare
      ? [
          {
            increment,
            label: STEP_LABELS[increment],
            version: `${prefix}${isShort ? bare.replace(TRAILING_ZERO, "") : bare}`,
          },
        ]
      : [];
  });
  const usual = steps.find(
    ({ increment }) => increment === versions?.defaultIncrement
  );
  return {
    current,
    prefix,
    steps,
    suggested: versions?.autoVersioning ? (usual?.version ?? "") : "",
  };
};
