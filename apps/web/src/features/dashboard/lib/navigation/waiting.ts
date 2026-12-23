import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import type { SectionId } from "@/features/dashboard/lib/navigation/section-table";
import { countOf, wordFor } from "@/lib/count-words";
import { andWords } from "@/lib/list-words";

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
export const cappedCount = (count: number): string =>
  count >= COUNT_LIMIT ? `${COUNT_LIMIT - 1}+` : String(count);

const waitingSignal = (
  count: number,
  describe: (count: string) => string
): SectionSignal | undefined => {
  if (count === 0) {
    return undefined;
  }
  const shown = cappedCount(count);
  return { count: shown, detail: describe(shown), tone: "waiting" };
};

const feedbackSignal = ({
  firstAnswer,
  pendingReview,
}: WaitingSummary["feedback"]): SectionSignal | undefined => {
  const parts = [
    pendingReview > 0 ? `${cappedCount(pendingReview)} to review` : null,
    firstAnswer > 0 ? `${cappedCount(firstAnswer)} without an answer` : null,
  ].filter((part) => part !== null);
  return waitingSignal(firstAnswer + pendingReview, () => parts.join(", "));
};

const changelogSignal = ({
  drafts,
  scheduled,
}: WaitingSummary["changelog"]): SectionSignal | undefined => {
  if (drafts > 0) {
    return waitingSignal(
      drafts,
      (count) => `${count} ${wordFor(drafts, "draft", "drafts")}`
    );
  }
  return scheduled > 0
    ? { detail: `${cappedCount(scheduled)} scheduled` }
    : undefined;
};

const surveysSignal = (responses: number): SectionSignal | undefined =>
  responses > 0
    ? {
        detail: `${cappedCount(responses)} ${wordFor(responses, "answer", "answers")} this week`,
      }
    : undefined;

const TROUBLE = {
  down: { tone: "down", words: "down" },
  failing: { tone: "slow", words: "having trouble" },
  slow: { tone: "slow", words: "slow" },
} as const satisfies Record<
  NonNullable<ServiceStatus["trouble"]>,
  { tone: SignalTone; words: string }
>;

const troubleSignal = (
  trouble: NonNullable<ServiceStatus["trouble"]>,
  affectedMonitors: string[]
): SectionSignal => {
  const { tone, words } = TROUBLE[trouble];
  const verb = affectedMonitors.length > 1 ? "are" : "is";
  const names = andWords(affectedMonitors) || "Something";
  return { detail: `${names} ${verb} ${words}`, tone };
};

/** What the checks see comes first, then what the team has announced. */
const statusSignal = ({
  affectedMonitors,
  level,
  openIncidents,
  trouble,
  worstSeverity,
}: ServiceStatus): SectionSignal => {
  if (trouble) {
    return troubleSignal(trouble, affectedMonitors);
  }
  if (openIncidents > 0) {
    return {
      detail: countOf(openIncidents, "open incident"),
      tone: worstSeverity === "minor" ? "slow" : "down",
    };
  }
  if (level === "no_monitors") {
    return { detail: "Not set up" };
  }
  return level === "maintenance"
    ? { detail: "Maintenance in progress", tone: "slow" }
    : { detail: "All systems up", tone: "live" };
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
            ? { detail: `${cappedCount(waiting.roadmap.inReview)} in review` }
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
  return count > 0 ? `${cappedCount(count)} waiting` : undefined;
};
