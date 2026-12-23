import type { api } from "@reflet/backend/convex/_generated/api";
import { MAX_SLUG_LENGTH } from "@reflet/backend/convex/shared/constants";
import type { FunctionReturnType } from "convex/server";
import type { StageStatus, WorkspaceStage } from "@/lib/stage";

export type StaleAction = "archive" | "close";

/** Everything the General page edits, as the fields hold it. */
export interface GeneralValues {
  defaultStatus: StageStatus;
  isPublic: boolean;
  name: string;
  requireApproval: boolean;
  slug: string;
  staleAction: StaleAction;
  /** As typed. Only a whole number of days can be saved. */
  staleDays: string;
  staleEnabled: boolean;
  staleKeeps: StageStatus[];
}

type Workspace = NonNullable<
  FunctionReturnType<typeof api.organizations.queries.getBySlug>
>;
type StaleSettings = FunctionReturnType<
  typeof api.feedback.stale.getSettings
>["settings"];

const MAX_STALE_DAYS = 3650;
const DEFAULT_STALE_DAYS = 90;
const DIGITS_ONLY = /^\d+$/;
const NON_SLUG_CHARS = /[^a-z0-9]+/g;
const EDGE_HYPHENS = /^-+|-+$/g;

/** Finished requests are never touched, so only these can be left alone. */
export const KEEPABLE_STATUSES = [
  "open",
  "under_review",
  "planned",
  "in_progress",
] as const satisfies readonly StageStatus[];

export const toGeneralValues = (
  workspace: Pick<Workspace, "feedbackSettings" | "isPublic" | "name" | "slug">,
  stale: StaleSettings
): GeneralValues => ({
  defaultStatus: workspace.feedbackSettings?.defaultStatus ?? "open",
  isPublic: workspace.isPublic,
  name: workspace.name,
  requireApproval: workspace.feedbackSettings?.requireApproval ?? false,
  slug: workspace.slug,
  staleAction: stale?.action ?? "close",
  staleDays: String(stale?.daysInactive ?? DEFAULT_STALE_DAYS),
  staleEnabled: stale?.enabled ?? false,
  staleKeeps: stale?.excludeStatuses ?? ["planned", "in_progress"],
});

/** A hyphen can be typed between two words: the edges are cut on saving. */
export const toSlugDraft = (text: string): string =>
  text.toLowerCase().replace(NON_SLUG_CHARS, "-").slice(0, MAX_SLUG_LENGTH);

export const trimSlug = (slug: string): string =>
  slug.replace(EDGE_HYPHENS, "");

export const parseStaleDays = (text: string): number | null => {
  const days = DIGITS_ONLY.test(text) ? Number(text) : Number.NaN;
  return days >= 1 && days <= MAX_STALE_DAYS ? days : null;
};

export type GeneralErrors = Partial<
  Record<"name" | "slug" | "staleDays", string>
>;

export const findGeneralErrors = (values: GeneralValues): GeneralErrors => ({
  ...(values.name.trim() ? {} : { name: "Give the workspace a name." }),
  ...(trimSlug(values.slug).length >= 2
    ? {}
    : { slug: "Use at least two letters or numbers." }),
  ...(values.staleEnabled && parseStaleDays(values.staleDays) === null
    ? { staleDays: `Enter a whole number from 1 to ${MAX_STALE_DAYS}.` }
    : {}),
});

export interface StageChoice {
  label: string;
  value: StageStatus;
}

/** Where a new request can start: the workspace's own name for each stage. */
export const startingStages = (
  stages: readonly WorkspaceStage[],
  current: StageStatus
): StageChoice[] => {
  const choices = new Map<StageStatus, string>();
  for (const { name, semanticStatus } of stages) {
    const isFinished =
      semanticStatus === "completed" || semanticStatus === "closed";
    if (
      !choices.has(semanticStatus) &&
      (!isFinished || semanticStatus === current)
    ) {
      choices.set(semanticStatus, name);
    }
  }
  return [...choices].map(([value, label]) => ({ label, value }));
};

const TAKEN = /already taken/;
const RESERVED = /reserved/;

/** The API talks about slugs, the page about addresses. */
export const toAddressMessage = (message: string): string => {
  if (TAKEN.test(message)) {
    return "Another workspace already uses this address.";
  }
  return RESERVED.test(message)
    ? "Reflet needs this address itself. Try another one."
    : message;
};
