import { useSearchParams } from "next/navigation";
import type { InboxLocation } from "@/features/inbox/lib/inbox-location";
import {
  inboxQuery,
  readInboxLocation,
} from "@/features/inbox/lib/inbox-location";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import { chosenAddress } from "@/lib/departure";

/** Read from the window: two changes in one event both count. */
const currentLocation = (): InboxLocation =>
  readInboxLocation(new URLSearchParams(window.location.search));

const hrefFor = (change: Partial<InboxLocation>): string =>
  `${window.location.pathname}${inboxQuery({ ...currentLocation(), ...change })}`;

/** Another page may still be loading, and they chose it already. */
const isStaying = (): boolean =>
  chosenAddress().pathname === window.location.pathname;

/**
 * What people look at right now. Ask this after a wait, before you move them:
 * the page that started the work can be an old one by then.
 */
export const isLookingAt = (conversationId: ConversationId): boolean =>
  isStaying() && currentLocation().conversationId === conversationId;

/** The same for the email to somebody new. */
export const isLookingAtNewEmail = (): boolean =>
  isStaying() && currentLocation().isWritingEmail;

/** Hands back whether they are still where they were when you called it. */
export const watchPlace = (): (() => boolean) => {
  const { href } = window.location;
  return () => isStaying() && window.location.href === href;
};

/**
 * Next.js follows `pushState`, so moving between conversations never waits for
 * the server.
 */
export function useInboxLocation() {
  return {
    ...readInboxLocation(useSearchParams()),
    /** A step people can go back from. */
    go: (change: Partial<InboxLocation>) =>
      window.history.pushState(null, "", hrefFor(change)),
    /** Walking through the list leaves one entry in the history, not twenty. */
    replace: (change: Partial<InboxLocation>) =>
      window.history.replaceState(null, "", hrefFor(change)),
  };
}

export type InboxNavigation = ReturnType<typeof useInboxLocation>;
