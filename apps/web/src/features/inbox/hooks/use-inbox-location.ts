import { useSearchParams } from "next/navigation";
import type { InboxLocation } from "@/features/inbox/lib/inbox-location";
import {
  inboxQuery,
  readInboxLocation,
} from "@/features/inbox/lib/inbox-location";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import { announceDeparture, chosenAddress } from "@/lib/departure";

/** Read from the window: two changes in one event both count. */
const currentLocation = (): InboxLocation =>
  readInboxLocation(new URLSearchParams(window.location.search));

const hrefFor = (change: Partial<InboxLocation>): string =>
  `${window.location.pathname}${inboxQuery({ ...currentLocation(), ...change })}`;

/**
 * Where people chose to be, which can still be loading. Null on another page.
 * Ask this after a wait, before you move them: the page that started the work
 * can be an old one by then.
 */
const chosenLocation = (): InboxLocation | null => {
  const { pathname, searchParams } = chosenAddress();
  return pathname === window.location.pathname
    ? readInboxLocation(searchParams)
    : null;
};

export const isLookingAt = (conversationId: ConversationId): boolean =>
  chosenLocation()?.conversationId === conversationId;

/** The same for the email to somebody new. */
export const isLookingAtNewEmail = (): boolean =>
  chosenLocation()?.isWritingEmail === true;

/** False once they chose another page or conversation, also while it loads. */
export const isStaying = (): boolean =>
  chosenAddress().href === window.location.href;

/** Hands back whether they are still where they were when you called it. */
export const watchPlace = (): (() => boolean) => {
  const { href } = window.location;
  return () => chosenAddress().href === href;
};

/** The router says where people go, but not when the inbox does it itself. */
const announced = (change: Partial<InboxLocation>): string => {
  const href = hrefFor(change);
  announceDeparture(href);
  return href;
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
      window.history.pushState(null, "", announced(change)),
    /** Walking through the list leaves one entry in the history, not twenty. */
    replace: (change: Partial<InboxLocation>) =>
      window.history.replaceState(null, "", announced(change)),
  };
}

export type InboxNavigation = ReturnType<typeof useInboxLocation>;
