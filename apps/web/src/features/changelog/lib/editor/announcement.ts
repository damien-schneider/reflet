import type { api } from "@reflet/backend/convex/_generated/api";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import type { Announcement } from "@reflet/backend/convex/changelog/tableFields";
import type { FunctionReturnType } from "convex/server";
import type { SubscriberCount } from "@/features/changelog/lib/releases/release-copy";
import {
  isNobody,
  peopleText,
} from "@/features/changelog/lib/releases/release-copy";
import { countOf, countText, wordFor } from "@/lib/count-words";
import { nearDayLabel } from "@/lib/moment-label";

export type Audience = NonNullable<
  FunctionReturnType<typeof api.changelog.announcements.queries.getAudience>
>;

export type WrittenForRequest = NonNullable<
  FunctionReturnType<typeof api.changelog.releases.written_for.forRelease>
>[number];

/** The reach of a release nobody asked for, as far as we know. */
export const subscribersOnly = (subscribers: SubscriberCount): Audience => {
  const { emailsEnabled, isPartial, subscriberCount } = subscribers;
  const planBlock = emailsEnabled ? null : ("plan" as const);
  return {
    byReason: { author: 0, follower: 0, voter: 0 },
    inBoth: 0,
    isPartial,
    linkedRequestCount: 0,
    notifiedAt: null,
    requesters: 0,
    requestersBlockedBy: planBlock ?? "no_requests",
    subscribers: subscriberCount,
    subscribersBlockedBy:
      planBlock ?? (isNobody(subscribers) ? "no_subscribers" : null),
    total: subscriberCount,
    unreachable: { noVerifiedEmail: 0, turnedOff: 0 },
  };
};

type Stage = Pick<
  Doc<"organizationStatuses">,
  "_id" | "name" | "semanticStatus"
>;

interface UsualChoice {
  pushToGithub: boolean;
  stages: readonly Stage[];
}

/** What a release does on publish before anybody touched the switches. */
export const usualAnnouncement = ({
  pushToGithub,
  stages,
}: UsualChoice): Announcement => ({
  emailSubscribers: true,
  moveRequestsTo:
    stages.find(({ semanticStatus }) => semanticStatus === "completed")?._id ??
    null,
  notifyVoters: true,
  pushToGithub,
});

/** One line of "When you publish". */
export interface Consequence {
  /** Why the switch cannot be used. "plan" comes with a way to Pro. */
  blockedBy?: "plan" | "nothing_to_do";
  sub: string;
  title: string;
}

const alreadySent = ({ notifiedAt }: Audience): string =>
  notifiedAt === null
    ? "These emails already left."
    : `These emails left on ${nearDayLabel(notifiedAt)}. They only leave once.`;

const PLAN_NOTE = "Release emails need Pro.";

const subscribersNote = (
  { inBoth, isPartial, subscribersBlockedBy }: Audience,
  isPublic: boolean
): string => {
  const isForNobody = subscribersBlockedBy === "no_subscribers";
  if (!isPublic) {
    return isForNobody
      ? "Nobody on your team subscribed yet, and your workspace is private."
      : "Only your team, because your workspace is private";
  }
  if (isForNobody) {
    return "Nobody subscribed yet.";
  }
  return inBoth > 0
    ? `Includes ${countText({ count: inBoth, isPartial })} of the people who asked`
    : "Everyone who subscribed on your changelog";
};

/** "Email 218 changelog subscribers" */
export function subscribersConsequence(
  audience: Audience,
  isPublic: boolean
): Consequence {
  const { isPartial, subscribers, subscribersBlockedBy } = audience;
  const title =
    subscribers === 0
      ? "Email your changelog subscribers"
      : `Email ${countOf({ count: subscribers, isPartial }, "changelog subscriber")}`;
  if (subscribersBlockedBy === "plan") {
    return { blockedBy: "plan", sub: PLAN_NOTE, title };
  }
  if (subscribersBlockedBy === "already_sent") {
    return { blockedBy: "nothing_to_do", sub: alreadySent(audience), title };
  }
  const sub = subscribersNote(audience, isPublic);
  return subscribersBlockedBy === "no_subscribers"
    ? { blockedBy: "nothing_to_do", sub, title }
    : { sub, title };
}

const unreachableNote = ({
  noVerifiedEmail,
  turnedOff,
}: Audience["unreachable"]) =>
  [
    noVerifiedEmail > 0
      ? `${countText(noVerifiedEmail)} more left no verified address.`
      : null,
    turnedOff > 0 ? `${countText(turnedOff)} turned these emails off.` : null,
  ]
    .filter((note) => note !== null)
    .join(" ");

const nobodyAsked = (isPublic: boolean): string =>
  isPublic
    ? "Nobody who asked left a verified address."
    : "Nobody on your team asked, and your workspace is private.";

const requestersNote = (requesters: number, isPublic: boolean): string =>
  isPublic
    ? wordFor(
        requesters,
        "They get an email.",
        "Everyone who wrote, voted or follows gets an email."
      )
    : "Only your team gets an email, because your workspace is private.";

/** "Tell the 29 people who asked" */
export function requestersConsequence(
  audience: Audience,
  isPublic: boolean
): Consequence {
  const { isPartial, requesters, requestersBlockedBy, unreachable } = audience;
  const note = unreachableNote(unreachable);
  let title = "Tell the people who asked";
  if (requesters === 1) {
    title = "Tell the one person who asked";
  } else if (requesters > 1) {
    title = `Tell the ${countText({ count: requesters, isPartial })} people who asked`;
  }
  if (requestersBlockedBy === "plan") {
    return { blockedBy: "plan", sub: PLAN_NOTE, title };
  }
  if (requestersBlockedBy === "already_sent") {
    return { blockedBy: "nothing_to_do", sub: alreadySent(audience), title };
  }
  if (requestersBlockedBy === "no_requests") {
    return {
      blockedBy: "nothing_to_do",
      sub: "Link the requests this release answers.",
      title,
    };
  }
  if (requestersBlockedBy === "nobody_reachable") {
    return {
      blockedBy: "nothing_to_do",
      sub: note || nobodyAsked(isPublic),
      title,
    };
  }
  const people = requestersNote(requesters, isPublic);
  return { sub: note ? `${people} ${note}` : people, title };
}

const requestsPhrase = (requestCount: number): string => {
  if (requestCount === 1) {
    return "the request";
  }
  return requestCount === 2 ? "both requests" : `all ${requestCount} requests`;
};

/** "Mark both requests as Shipped" */
export function stageConsequence(
  requestCount: number,
  stage: Stage | undefined
): Consequence {
  if (requestCount === 0) {
    return {
      blockedBy: "nothing_to_do",
      sub: "Link the requests this release answers.",
      title: stage
        ? `Mark the requests as ${stage.name}`
        : "Move the requests along",
    };
  }
  return {
    sub: stage
      ? "On your board and your public roadmap"
      : "They stay where they are",
    title: stage
      ? `Mark ${requestsPhrase(requestCount)} as ${stage.name}`
      : `Move ${requestsPhrase(requestCount)} along`,
  };
}

/** Everybody who gets an email, each counted once. Null when no email leaves. */
export function emailCount(
  {
    requesters,
    requestersBlockedBy,
    subscribers,
    subscribersBlockedBy,
    total,
  }: Audience,
  { emailSubscribers, notifyVoters }: Announcement
): number | null {
  const tellsRequesters = notifyVoters && requestersBlockedBy === null;
  const tellsSubscribers = emailSubscribers && subscribersBlockedBy === null;
  if (tellsRequesters && tellsSubscribers) {
    return total;
  }
  if (tellsSubscribers) {
    return subscribers;
  }
  return tellsRequesters ? requesters : null;
}

/** The last thing somebody reads before they press publish. */
export function reachSentence(
  audience: Audience,
  announcement: Announcement
): string {
  const people = emailCount(audience, announcement);
  if (people === null) {
    return "Nobody gets an email.";
  }
  const told =
    people === 0
      ? "We couldn’t count everyone who gets an email."
      : `${peopleText(people, audience.isPartial)} ${wordFor(people, "gets", "get")} an email.`;
  return `${told} You have a minute to take it back.`;
}
