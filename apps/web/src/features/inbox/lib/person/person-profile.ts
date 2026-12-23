import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import type { PersonFact } from "@/components/person/person-facts";
import {
  browserLabel,
  languageLabel,
  pageLabel,
} from "@/features/inbox/lib/person/conversation-person";
import { countOf } from "@/lib/count-words";
import type { PersonTrust } from "@/lib/person";

export type PersonProfile = NonNullable<
  FunctionReturnType<typeof api.people.profile.get>
>;

const TRUST: Record<PersonProfile["kind"], PersonTrust> = {
  named: "unverified",
  portal: "portal",
  verified: "verified",
  visitor: "visitor",
};

export const profileTrust = ({
  kind,
}: Pick<PersonProfile, "kind">): PersonTrust => TRUST[kind];

const readableValue = (
  value: PersonProfile["appFields"][number]["value"]
): string => {
  if (typeof value === "boolean") {
    return value ? "yes" : "no";
  }
  return String(value);
};

/** What the browser told us. A claim about a device, never about a person. */
export const seenFacts = (seen: PersonProfile["seen"]): PersonFact[] => {
  if (!seen) {
    return [];
  }
  const facts = [
    { label: "Page", value: pageLabel(seen.pageUrl) },
    { label: "Browser", value: browserLabel(seen) },
    { label: "Language", value: languageLabel(seen.language) },
    { label: "Time zone", value: seen.timeZone?.replaceAll("_", " ") ?? null },
    { label: "Came from", value: pageLabel(seen.referrer) },
  ];
  return facts.flatMap(({ label, value }) => (value ? [{ label, value }] : []));
};

/** The facts under the name: the app's own for people it signed. */
export const profileFacts = (
  profile: Pick<PersonProfile, "appFields" | "kind" | "seen">
): PersonFact[] =>
  profile.kind === "visitor"
    ? seenFacts(profile.seen)
    : profile.appFields.map(({ key, value }) => ({
        label: key,
        value: readableValue(value),
      }));

const REPLIES = {
  full: "Replies also go out by email.",
  no_email: "No email. They see replies only in the chat.",
  notice: "They get an email with a link when you reply.",
  paused: "Email sending is paused. They see replies only in the chat.",
  suppressed:
    "Email to them bounced or was unsubscribed. They see replies only in the chat.",
  unverified_contact:
    "Email not confirmed yet. They see replies only in the chat.",
} as const satisfies Record<
  NonNullable<PersonProfile["reach"]["replies"]>["reason"],
  string
>;

export const repliesReach = ({
  replies,
}: PersonProfile["reach"]): string | undefined =>
  replies ? REPLIES[replies.reason] : undefined;

const RELEASES = {
  cannot_open:
    "Your workspace is private, so only your team hears about releases.",
  emailed: "They get an email when something they asked for ships.",
  no_verified_email: "No confirmed email, so no news about releases.",
  not_on_plan: "Emails about releases are part of a paid plan.",
  turned_off: "They turned off emails about releases.",
} as const satisfies Record<
  PersonProfile["reach"]["releases"]["reason"],
  string
>;

export const releasesReach = ({ releases }: PersonProfile["reach"]): string =>
  RELEASES[releases.reason];

interface Countable {
  count: number;
  hasMore: boolean;
}

/** "1 vote", "6 requests", "100+ votes". */
export const countLabel = (
  { count, hasMore }: Countable,
  noun: string
): string => countOf({ count, isPartial: hasMore }, noun);

/** Under the name, with a warning when nobody confirmed the address. */
export const profileContact = ({
  email,
  isEmailConfirmed,
}: Pick<PersonProfile, "email" | "isEmailConfirmed">): string => {
  if (!email) {
    return "No email yet";
  }
  return isEmailConfirmed ? email : `${email}, not confirmed`;
};
