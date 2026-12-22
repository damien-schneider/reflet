import { useSearchParams } from "next/navigation";
import type { InboxLocation } from "@/features/inbox/lib/inbox-location";
import {
  inboxQuery,
  readInboxLocation,
} from "@/features/inbox/lib/inbox-location";

const hrefFor = (change: Partial<InboxLocation>): string => {
  // read from the window: two changes in one event both count
  const current = readInboxLocation(
    new URLSearchParams(window.location.search)
  );
  return `${window.location.pathname}${inboxQuery({ ...current, ...change })}`;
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
