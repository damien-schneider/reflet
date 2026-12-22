import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

type ReleaseList = FunctionReturnType<
  typeof api.changelog.subscriptions.confirmByToken
>;
type StatusConfirmation = FunctionReturnType<
  typeof api.status.subscriptions.confirm
>;
type StatusUnsubscription = FunctionReturnType<
  typeof api.status.subscriptions.unsubscribe
>;

/** What a link from an email did, in words. */
export interface SubscriptionOutcome {
  /** The page the emails are about. */
  link?: { href: string; label: string };
  text: string;
  title: string;
  /** "undoable" keeps the way back for a click by mistake. */
  tone: "done" | "undoable" | "failed";
}

const changelogLink = (changelogUrl: string | null) =>
  changelogUrl
    ? { link: { href: changelogUrl, label: "Read the changelog" } }
    : {};

export const releasesConfirmed = ({
  alreadyDone,
  changelogUrl,
  organizationName,
}: ReleaseList): SubscriptionOutcome => ({
  ...changelogLink(changelogUrl),
  text: `You get an email when ${organizationName} publishes a release.`,
  title: alreadyDone ? "You’re already subscribed" : "You’re subscribed",
  tone: "done",
});

export const releasesUnsubscribed = ({
  changelogUrl,
  list,
  organizationName,
}: ReleaseList): SubscriptionOutcome => ({
  ...changelogLink(changelogUrl),
  text:
    list === "requests"
      ? `You will get no more emails from ${organizationName} about requests and releases.`
      : `You will get no more release emails from ${organizationName}.`,
  title: "You’re unsubscribed",
  tone: "undoable",
});

export const statusConfirmed = (
  confirmation: StatusConfirmation
): SubscriptionOutcome =>
  confirmation
    ? {
        link: {
          href: confirmation.statusPageUrl,
          label: "Open the status page",
        },
        text: `You get an email when ${confirmation.organizationName} has an incident or plans maintenance.`,
        title: "You’re subscribed",
        tone: "done",
      }
    : {
        text: "This status page no longer exists, so there is nothing to send you.",
        title: "Nothing to confirm",
        tone: "failed",
      };

export const statusUnsubscribed = ({
  organizationName,
  success,
}: StatusUnsubscription): SubscriptionOutcome =>
  success
    ? {
        text: `You will get no more status emails${organizationName ? ` from ${organizationName}` : ""}.`,
        title: "You’re unsubscribed",
        tone: "done",
      }
    : {
        text: "This link was used before. You get no more of these emails.",
        title: "You’re already off this list",
        tone: "done",
      };

export const CONFIRM_FAILED: SubscriptionOutcome = {
  text: "It was already used, or it is incomplete. If you confirmed before, you are on the list. If not, subscribe again to get a new link.",
  title: "This link no longer works",
  tone: "failed",
};

export const UNSUBSCRIBE_FAILED: SubscriptionOutcome = {
  text: "It may be incomplete. Open the unsubscribe link in your latest email instead.",
  title: "This link doesn’t work",
  tone: "failed",
};
