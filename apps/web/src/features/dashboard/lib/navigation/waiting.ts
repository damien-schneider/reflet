import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import type { SectionId } from "@/features/dashboard/lib/navigation/section-table";

export type WaitingSummary = NonNullable<
  FunctionReturnType<typeof api.organizations.waiting.get>
>;
export type ServiceStatus = NonNullable<
  FunctionReturnType<typeof api.organizations.waiting.getStatus>
>;

export type SignalTone = "down" | "live" | "slow" | "waiting";

/** What a section says about itself before you open it. */
export interface SectionSignal {
  /** How many things wait, for a place that shows a number. */
  count?: string;
  /** "3 waiting". Follows the name of the section. */
  detail: string;
  /** Without one, nothing here needs you: the words are enough. */
  tone?: SignalTone;
}

/** The counts of the server stop here. */
const COUNT_LIMIT = 100;

export const formatCount = (count: number): string =>
  count >= COUNT_LIMIT ? `${COUNT_LIMIT - 1}+` : String(count);

const waitingSignal = (
  count: number,
  describe: (count: string) => string
): SectionSignal | undefined => {
  if (count === 0) {
    return undefined;
  }
  const shown = formatCount(count);
  return { count: shown, detail: describe(shown), tone: "waiting" };
};

const feedbackSignal = ({
  firstAnswer,
  pendingReview,
}: WaitingSummary["feedback"]): SectionSignal | undefined => {
  const parts = [
    pendingReview > 0 ? `${formatCount(pendingReview)} to review` : null,
    firstAnswer > 0 ? `${formatCount(firstAnswer)} without an answer` : null,
  ].filter((part) => part !== null);
  return waitingSignal(firstAnswer + pendingReview, () => parts.join(", "));
};

const changelogSignal = ({
  drafts,
  scheduled,
}: WaitingSummary["changelog"]): SectionSignal | undefined => {
  if (drafts > 0) {
    return waitingSignal(drafts, (count) =>
      drafts === 1 ? "1 draft" : `${count} drafts`
    );
  }
  return scheduled > 0
    ? { detail: `${formatCount(scheduled)} scheduled` }
    : undefined;
};

const surveysSignal = (responses: number): SectionSignal | undefined =>
  responses > 0
    ? {
        detail: `${formatCount(responses)} ${responses === 1 ? "answer" : "answers"} this week`,
      }
    : undefined;

const namesOf = (monitors: readonly string[]): string =>
  new Intl.ListFormat("en").format(monitors);

const statusSignal = ({
  affectedMonitors,
  level,
}: ServiceStatus): SectionSignal => {
  const names = namesOf(affectedMonitors);
  const verb = affectedMonitors.length > 1 ? "are" : "is";
  switch (level) {
    case "operational":
      return { detail: "All systems up", tone: "live" };
    case "degraded":
      return {
        detail: names ? `${names} ${verb} slow` : "Something is slow",
        tone: "slow",
      };
    case "major_outage":
      return {
        detail: names ? `${names} ${verb} down` : "Something is down",
        tone: "down",
      };
    case "maintenance":
      return { detail: "Maintenance in progress", tone: "slow" };
    default:
      return { detail: "Not set up" };
  }
};

/** What waits in each section. A section with nothing to say is left out. */
export const sectionSignals = (
  waiting: WaitingSummary | null | undefined,
  status: ServiceStatus | null | undefined
): Partial<Record<SectionId, SectionSignal>> => ({
  ...(waiting
    ? {
        changelog: changelogSignal(waiting.changelog),
        feedback: feedbackSignal(waiting.feedback),
        inbox: waitingSignal(
          waiting.inbox?.waiting ?? 0,
          (count) => `${count} waiting`
        ),
        roadmap:
          waiting.roadmap.inReview > 0
            ? { detail: `${formatCount(waiting.roadmap.inReview)} in review` }
            : undefined,
        surveys: surveysSignal(waiting.surveys.responsesThisWeek),
      }
    : {}),
  ...(status ? { status: statusSignal(status) } : {}),
});

/** One line for a whole workspace: what somebody is waiting on. */
export const workspaceWaiting = (
  waiting: { conversations: number; reviews: number } | null | undefined
): string | undefined => {
  const count = waiting ? waiting.conversations + waiting.reviews : 0;
  return count > 0 ? `${formatCount(count)} waiting` : undefined;
};
