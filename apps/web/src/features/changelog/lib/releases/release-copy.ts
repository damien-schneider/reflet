import type { api } from "@reflet/backend/convex/_generated/api";
import { UNTITLED_RELEASE_TITLE } from "@reflet/backend/convex/changelog/release_text";
import type { FunctionReturnType } from "convex/server";
import { countOf, wordFor } from "@/lib/count-words";
import { nearDayLabel, nearMomentLabel } from "@/lib/moment-label";

export type ReleaseList = FunctionReturnType<
  typeof api.changelog.releases.list.forTeam
>;

export type ReleaseRow = ReleaseList["unpublished"][number];

export type SubscriberCount = NonNullable<
  FunctionReturnType<typeof api.changelog.subscriptions.getAnnouncementAudience>
>;

/** "1 person", "218 people", "3,000+ people". */
export const peopleText = (count: number, isPartial = false): string =>
  countOf({ count, isPartial }, "person", "people");

/** "Nobody" is only said once everybody was counted. */
export const isNobody = ({
  isPartial,
  subscriberCount,
}: SubscriberCount): boolean => subscriberCount === 0 && !isPartial;

const subscribersText = ({
  isPartial,
  subscriberCount,
}: SubscriberCount): string =>
  subscriberCount === 0
    ? "your subscribers"
    : peopleText(subscriberCount, isPartial);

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

export interface Readers {
  /** Whether customers can open the changelog. */
  isPublic: boolean;
  subscribers: SubscriberCount;
}

function scheduledLine(
  release: ReleaseRow & { scheduledPublishAt: number },
  readers: Readers | null,
  now: number
): ReleaseLine {
  const subscribers = readers?.subscribers;
  const when = nearMomentLabel(release.scheduledPublishAt, now);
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
  const requesters =
    readers?.isPublic === false
      ? "everyone on your team who asked"
      : "everyone who asked";
  const audience = [
    emailSubscribers && subscribers && !isNobody(subscribers)
      ? subscribersText(subscribers)
      : null,
    notifyVoters && release.requestCount > 0 ? requesters : null,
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
  readers: Readers | null,
  now = Date.now()
): ReleaseLine {
  if (release.publishedAt !== undefined) {
    return publishedLine(release);
  }
  const { scheduledPublishAt } = release;
  return scheduledPublishAt === undefined
    ? draftLine(release)
    : scheduledLine({ ...release, scheduledPublishAt }, readers, now);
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

const readersSentence = ({ isPublic, subscribers }: Readers): string => {
  const { emailsEnabled, isPartial, subscriberCount } = subscribers;
  if (!isPublic && (subscriberCount === 0 || !emailsEnabled)) {
    return "Your workspace is private, so only your team can read them.";
  }
  if (!emailsEnabled) {
    return "Everyone can read them on your changelog. Release emails need Pro.";
  }
  if (isNobody(subscribers)) {
    return "Nobody subscribed to your release emails yet.";
  }
  return subscriberCount === 0
    ? "Your subscribers get release emails."
    : `${peopleText(subscriberCount, isPartial)} ${wordFor(subscriberCount, "gets", "get")} release emails.`;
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
