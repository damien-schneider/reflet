import { useEffect, useEffectEvent } from "react";
import type { InboxList } from "@/features/inbox/hooks/use-inbox-list";
import type { InboxNavigation } from "@/features/inbox/hooks/use-inbox-location";
import { isStaying } from "@/features/inbox/hooks/use-inbox-location";

const showsBothPanes = () => window.matchMedia("(min-width: 48rem)").matches;

interface OpenFirstOptions {
  isSearching: boolean;
  list: InboxList;
  navigation: InboxNavigation;
}

/**
 * Coming to the inbox opens whoever waits longest at the top, so the first
 * answer is one step away. It happens once per visit: a message that arrives
 * while you look at an empty pane never opens itself.
 */
export function useOpenFirst({
  isSearching,
  list,
  navigation,
}: OpenFirstOptions) {
  const { conversationId, isWritingEmail, view } = navigation;
  const isBlank = conversationId === null && !isWritingEmail && !isSearching;
  const isLoaded = list.groups !== undefined;

  const openFirst = useEffectEvent(() => {
    const first = list.groups?.find(({ id }) => id === "waiting")?.rows[0];
    if (first && view === "active" && showsBothPanes() && isStaying()) {
      navigation.replace({ conversationId: first._id });
    }
  });

  useEffect(() => {
    if (isBlank && isLoaded) {
      openFirst();
    }
  }, [isBlank, isLoaded]);
}
