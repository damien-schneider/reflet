import type { api } from "@reflet/backend/convex/_generated/api";
import { UNTITLED_RELEASE_TITLE } from "@reflet/backend/convex/changelog/release_text";
import type { FunctionReturnType } from "convex/server";
import { format } from "date-fns";
import { nearDayLabel } from "@/lib/moment-label";

export type ReleaseList = FunctionReturnType<
  typeof api.changelog.releases.list.forTeam
>;

export type ReleaseRow = ReleaseList["unpublished"][number];

export type SubscriberCount = NonNullable<
  FunctionReturnType<typeof api.changelog.subscriptions.getAnnouncementAudience>
>;

/** "Jan 8 at 9:00 am" */
export const timeLabel = (at: number, now = Date.now()): string =>
  `${nearDayLabel(at, now)} at ${format(at, "h:mm aaa")}`;

/** "1 person", "218 people", "3,000+ people". */
export const peopleText = (count: number, isPartial = false): string => {
  const number = `${count.toLocaleString("en")}${isPartial ? "+" : ""}`;
  return `${number} ${count === 1 ? "person" : "people"}`;
};

export const isUntitled = (title: string): boolean =>
  title.trim() === "" || title === UNTITLED_RELEASE_TITLE;

export const releaseName = (title: string): string =>
  isUntitled(title) ? "Untitled draft" : title;

/** A schedule that passed without a publish. The backend looks every few minutes. */
const MISSED_AFTER_MS = 10 * 60_000;

export const isMissed = (
  { scheduledPublishAt }: Pick<ReleaseRow, "scheduledPublishAt">,
  now = Date.now()
): boolean =>
  scheduledPublishAt !== undefined &&
  scheduledPublishAt < now - MISSED_AFTER_MS;

export interface ReleaseLine {
  isWarning?: boolean;
  text: string;
}

function scheduledLine(
  release: ReleaseRow & { scheduledPublishAt: number },
  subscribers: SubscriberCount | null,
  now: number
): ReleaseLine {
  const when = timeLabel(release.scheduledPublishAt, now);
  if (isMissed(release, now)) {
    return {
      isWarning: true,
      text: `This should have gone out on ${when}. Open it to publish it now.`,
    };
  }
  if (subscribers?.emailsEnabled === false) {
    return { text: `Goes online on ${when}. Release emails need Pro.` };
  }
  const { emailSubscribers = true, notifyVoters = true } =
    release.announcement ?? {};
  const audience = [
    emailSubscribers && subscribers && subscribers.subscriberCount > 0
      ? peopleText(subscribers.subscriberCount, subscribers.isPartial)
      : null,
    notifyVoters && release.requestCount > 0 ? "everyone who asked" : null,
  ].filter((part) => part !== null);
  return {
    text:
      audience.length > 0
        ? `The email goes to ${audience.join(" and ")} on ${when}.`
        : `Goes online on ${when}, without an email.`,
  };
}

/** What a draft still needs, or how it starts. */
function draftLine({
  excerpt,
  hasPendingDraft,
  title,
}: ReleaseRow): ReleaseLine {
  if (hasPendingDraft) {
    return { text: "A new version of the text is waiting for your answer." };
  }
  if (excerpt) {
    return {
      text: isUntitled(title) ? `Needs a title. ${excerpt}` : excerpt,
    };
  }
  return {
    text: isUntitled(title) ? "Needs a title and a text." : "Needs a text.",
  };
}

function publishedLine({
  excerpt,
  githubPushStatus,
  sentCount = 0,
}: ReleaseRow): ReleaseLine {
  if (githubPushStatus === "failed") {
    return {
      isWarning: true,
      text: "The release on GitHub failed. Open it to try again.",
    };
  }
  if (sentCount > 0) {
    return { text: `Sent to ${peopleText(sentCount)}` };
  }
  return { text: excerpt || "Published without an email" };
}

/** The one line under the title of a release. */
export function releaseLine(
  release: ReleaseRow,
  subscribers: SubscriberCount | null,
  now = Date.now()
): ReleaseLine {
  if (release.publishedAt !== undefined) {
    return publishedLine(release);
  }
  const { scheduledPublishAt } = release;
  return scheduledPublishAt === undefined
    ? draftLine(release)
    : scheduledLine({ ...release, scheduledPublishAt }, subscribers, now);
}

export interface ReleaseGroups {
  drafts: ReleaseRow[];
  published: ReleaseRow[];
  scheduled: ReleaseRow[];
}

export const groupReleases = ({
  published,
  unpublished,
}: ReleaseList): ReleaseGroups => ({
  drafts: unpublished.filter((row) => row.scheduledPublishAt === undefined),
  published,
  scheduled: unpublished.filter((row) => row.scheduledPublishAt !== undefined),
});

interface Readers {
  /** Whether customers can open the changelog. */
  isPublic: boolean;
  subscribers: SubscriberCount;
}

const readersSentence = ({ isPublic, subscribers }: Readers): string => {
  const { emailsEnabled, isPartial, subscriberCount } = subscribers;
  if (!isPublic && (subscriberCount === 0 || !emailsEnabled)) {
    return "Your workspace is private, so only your team can read them.";
  }
  if (!emailsEnabled) {
    return "Everyone can read them on your changelog. Release emails need Pro.";
  }
  return subscriberCount === 0
    ? "Nobody subscribed to your release emails yet."
    : `${peopleText(subscriberCount, isPartial)} ${subscriberCount === 1 ? "gets" : "get"} release emails.`;
};

/** The sentence under the page title. */
export function releasesSentence(
  readers: Readers,
  { scheduled }: ReleaseGroups,
  now = Date.now()
): string {
  const next = scheduled.find((release) => !isMissed(release, now));
  return next?.scheduledPublishAt === undefined
    ? readersSentence(readers)
    : `${readersSentence(readers)} The next one goes out ${nearDayLabel(next.scheduledPublishAt, now)}.`;
}
