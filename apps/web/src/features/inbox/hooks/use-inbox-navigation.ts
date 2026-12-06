"use client";

import { useState } from "react";
import type { InboxView } from "@/features/inbox/lib/inbox-views";

/** The inbox view, search and chosen conversation, following `?conversation=` links. */
export function useInboxNavigation(linkedId: string | null) {
  const [view, setView] = useState<InboxView>("open");
  const [searchQuery, setSearchQuery] = useState("");
  const [chosenId, setSelectedId] = useState<string | null>(linkedId);
  const [lastLinkedId, setLastLinkedId] = useState(linkedId);
  const [isFollowingLink, setIsFollowingLink] = useState(linkedId !== null);
  if (linkedId !== lastLinkedId) {
    setLastLinkedId(linkedId);
    if (linkedId) {
      setSelectedId(linkedId);
      setSearchQuery("");
      setIsFollowingLink(true);
    }
  }

  // a link can point at a conversation the current view hides, e.g. one resolved since the alert
  const followLink = (conversations: { _id: string }[] | undefined) => {
    if (!(isFollowingLink && conversations)) {
      return;
    }
    setIsFollowingLink(false);
    const isLinkInView = conversations.some(({ _id }) => _id === chosenId);
    if (view !== "all" && !isLinkInView) {
      setView("all");
    }
  };

  return {
    chosenId,
    followLink,
    searchQuery,
    setSearchQuery,
    setSelectedId,
    setView,
    view,
  };
}
