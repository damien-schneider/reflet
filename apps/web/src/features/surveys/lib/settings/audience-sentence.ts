import type { TriggerType } from "@reflet/survey-core";
import { format } from "date-fns";
import type { SettingsDraft } from "@/features/surveys/lib/settings/settings-draft";
import {
  takesPageUrl,
  takesRecontactDays,
} from "@/features/surveys/lib/settings/settings-draft";

const EVERYONE_PERCENT = 100;
const PATTERN_SEPARATOR = /[,\n]/;

const formatDay = (at: number): string => format(at, "MMM d, yyyy");

const numberFrom = (text: string): number | null => {
  const parsed = Number(text.trim());
  return text.trim() !== "" && Number.isFinite(parsed) ? parsed : null;
};

const countOf = (count: number, one: string): string =>
  `${count.toLocaleString("en-US")} ${count === 1 ? one : `${one}s`}`;

/** "/pricing", "/pricing or /checkout/*". Nothing when every page counts. */
const pagesOf = (draft: SettingsDraft): string | null => {
  const pages = takesPageUrl(draft.triggerType)
    ? draft.pageUrl
        .split(PATTERN_SEPARATOR)
        .map((page) => page.trim())
        .filter(Boolean)
    : [];
  return pages.length > 0
    ? new Intl.ListFormat("en-US", { type: "disjunction" }).format(pages)
    : null;
};

const TRIGGER_SENTENCE: Record<
  TriggerType,
  (draft: SettingsDraft, pages: string | null) => string
> = {
  event: (draft, pages) => {
    const name = draft.eventName.trim();
    const event = name ? `“${name}”` : "an event";
    return `Shows when your app sends ${event}${pages ? ` on ${pages}` : ""}.`;
  },
  exit_intent: (_, pages) =>
    `Shows when someone is about to leave ${pages ?? "the page"}.`,
  feedback_submitted: (_, pages) =>
    `Shows right after someone sends feedback${pages ? ` on ${pages}` : ""}.`,
  manual: () => "Shows when your code opens it.",
  page_visit: (_, pages) =>
    `Shows as soon as someone opens ${pages ?? "any page"}.`,
  time_delay: (draft, pages) => {
    const seconds = numberFrom(draft.delaySeconds);
    const wait = seconds === null ? "a while" : countOf(seconds, "second");
    return `Shows after ${wait} on ${pages ?? "any page"}.`;
  },
};

const waitWords = (days: number | null): string => {
  if (days === null || days < 1) {
    return "after a wait";
  }
  return days === 1 ? "every day" : `every ${countOf(days, "day")}`;
};

const repeatWords = (draft: SettingsDraft): string => {
  const wait = waitWords(numberFrom(draft.recontactDays));
  return draft.frequency === "until_completed"
    ? `again ${wait} until they finish it`
    : `again ${wait}, even after they answered`;
};

const audienceSentence = (draft: SettingsDraft): string => {
  const percent = numberFrom(draft.sampleRate) ?? EVERYONE_PERCENT;
  const isEveryone = percent >= EVERYONE_PERCENT;
  const repeats = takesRecontactDays(draft.frequency);
  if (isEveryone) {
    return repeats
      ? `Each person sees it ${repeatWords(draft)}.`
      : "Each person sees it once.";
  }
  return `${percent}% of people see it, ${repeats ? repeatWords(draft) : "once each"}.`;
};

const datesSentence = ({ endsAt, startsAt }: SettingsDraft): string | null => {
  if (startsAt !== null && endsAt !== null) {
    return `It runs from ${formatDay(startsAt)} to ${formatDay(endsAt)}.`;
  }
  if (startsAt !== null) {
    return `It starts on ${formatDay(startsAt)}.`;
  }
  return endsAt === null ? null : `It ends on ${formatDay(endsAt)}.`;
};

const limitSentence = ({ maxResponses }: SettingsDraft): string | null => {
  const limit = numberFrom(maxResponses);
  return limit === null || limit < 1
    ? null
    : `It closes after ${countOf(limit, "finished response")}.`;
};

/** The whole setup read out: "Shows as soon as someone opens /pricing. Each person sees it once." */
export const showingSentence = (draft: SettingsDraft): string =>
  [
    TRIGGER_SENTENCE[draft.triggerType](draft, pagesOf(draft)),
    audienceSentence(draft),
    datesSentence(draft),
    limitSentence(draft),
  ]
    .filter(Boolean)
    .join(" ");
