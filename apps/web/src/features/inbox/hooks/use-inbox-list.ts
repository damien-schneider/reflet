import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useState } from "react";
import { matchesConversationSearch } from "@/features/inbox/lib/conversation-search";
import {
  groupConversations,
  withOpenConversation,
} from "@/features/inbox/lib/inbox-groups";
import type { InboxLocation } from "@/features/inbox/lib/inbox-location";
import {
  EVERYONE,
  MINE,
  UNASSIGNED,
} from "@/features/inbox/lib/inbox-location";
import type {
  ConversationId,
  InboxRow,
} from "@/features/inbox/lib/inbox-types";
import type { ConversationStatus } from "@/features/support/lib/conversation-status";

const ACTIVE: ConversationStatus[] = ["open", "awaiting_reply"];
const CLOSED: ConversationStatus[] = ["resolved", "closed"];
/** What the server sends at most. */
export const LISTED_CONVERSATIONS = 200;

const belongsTo =
  (owner: string, viewerId: string | undefined) =>
  ({ assignedTo }: InboxRow): boolean => {
    if (owner === EVERYONE) {
      return true;
    }
    return owner === UNASSIGNED
      ? assignedTo === undefined
      : assignedTo === (owner === MINE ? viewerId : owner);
  };

interface InboxListOptions {
  location: InboxLocation;
  organizationId: Id<"organizations">;
  search: string;
  viewerId: string | undefined;
}

/** Loads what the address asks for. Closed conversations only when needed. */
function useInboxRows({
  location: { conversationId, view },
  organizationId,
  search,
}: InboxListOptions) {
  const active = useQuery(api.support.admin.list, {
    organizationId,
    status: ACTIVE,
  });
  const isLinkElsewhere =
    conversationId !== null &&
    active !== undefined &&
    !active.some((row) => row._id === conversationId);
  const closed = useQuery(
    api.support.admin.list,
    view === "closed" ||
      search !== "" ||
      isLinkElsewhere ||
      active?.length === 0
      ? { organizationId, status: CLOSED }
      : "skip"
  );
  const all = [...(active ?? []), ...(closed ?? [])];
  const linked = all.find((row) => row._id === conversationId);
  return {
    active,
    all,
    closed,
    /** Nobody ever wrote. The page explains how people can. */
    isNew: active?.length === 0 && closed?.length === 0,
    /** Both lists are here and the linked conversation is in neither. */
    isLinkBroken: isLinkElsewhere && closed !== undefined && !linked,
    linked,
  };
}

/**
 * The id stays while the row travels from one list to the other, so closing or
 * reopening never empties the page for a moment.
 */
function useOpenId(linkedId: string | null, found: ConversationId | undefined) {
  const [openId, setOpenId] = useState<ConversationId | null>(null);
  if (found && found !== openId) {
    setOpenId(found);
  }
  if (found) {
    return found;
  }
  return openId === linkedId ? openId : null;
}

export function useInboxList(options: InboxListOptions) {
  const { location, search, viewerId } = options;
  const { active, all, closed, isLinkBroken, isNew, linked } =
    useInboxRows(options);
  const isSearching = search !== "";
  const source = location.view === "closed" ? closed : active;
  const isLoaded = isSearching
    ? active !== undefined && closed !== undefined
    : source !== undefined && !(source.length === 0 && closed === undefined);
  const rows = isSearching
    ? all.filter((row) => matchesConversationSearch(row, search))
    : withOpenConversation(
        (source ?? []).filter(belongsTo(location.owner, viewerId)),
        linked ?? null
      );

  return {
    /** For the counts of the owner menu, before that menu filters them. */
    everyone: source ?? [],
    /** Undefined while loading. */
    groups: isLoaded ? groupConversations(rows) : undefined,
    isCut: (source?.length ?? 0) >= LISTED_CONVERSATIONS,
    isLinkBroken,
    isNew,
    openId: useOpenId(location.conversationId, linked?._id),
  };
}

export type InboxList = ReturnType<typeof useInboxList>;
