import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useSetAtom } from "jotai";
import { showUndoToast } from "@/components/state/undo-toast";
import type { InboxNavigation } from "@/features/inbox/hooks/use-inbox-location";
import {
  isLookingAt,
  watchPlace,
} from "@/features/inbox/hooks/use-inbox-location";
import type { InboxGroup } from "@/features/inbox/lib/inbox-groups";
import { nextWaiting } from "@/features/inbox/lib/inbox-groups";
import { inboxQuery } from "@/features/inbox/lib/inbox-location";
import type {
  ConversationId,
  InboxRow,
} from "@/features/inbox/lib/inbox-types";
import { orToast } from "@/features/inbox/lib/or-toast";
import type { ConversationPersonSource } from "@/features/inbox/lib/person/conversation-person";
import { shortName } from "@/features/inbox/lib/person/conversation-person";
import type { ConversationStatus } from "@/features/support/lib/conversation-status";
import { copyLink } from "@/lib/copy-link";
import { heldUnreadAtom } from "@/store/inbox-drafts";

/** What an action needs to know, from a row or from the open conversation. */
interface ActionTarget extends ConversationPersonSource {
  _id: ConversationId;
  status: ConversationStatus;
}

/** Below this the list and the conversation take turns on the screen. */
const showsBothPanes = () => window.matchMedia("(min-width: 48rem)").matches;

interface ActionOptions {
  groups: readonly InboxGroup<InboxRow>[] | undefined;
  navigation: InboxNavigation;
}

/** Saving takes time. Whoever went on with somebody else stays with them. */
function useClosing({ groups, navigation }: ActionOptions) {
  const updateStatus = useMutation(api.support.admin.updateStatus);

  const close = async (target: ActionTarget) => {
    const wasOpen = isLookingAt(target._id);
    const inbox = window.location.pathname;
    const next = showsBothPanes()
      ? nextWaiting(groups ?? [], target._id)
      : undefined;
    if (wasOpen && next) {
      navigation.replace({ conversationId: next._id });
    }
    const isClosed = await orToast(
      () => updateStatus({ id: target._id, status: "closed" }),
      "Couldn’t close the conversation. Try again."
    );
    if (!isClosed) {
      if (wasOpen && next && isLookingAt(next._id)) {
        navigation.replace({ conversationId: target._id });
      }
      return;
    }
    if (wasOpen && !next && isLookingAt(target._id)) {
      navigation.replace({ conversationId: null, isProfileOpen: false });
    }
    showUndoToast({
      message: `Conversation with ${shortName(target)} closed`,
      onUndo: async () => {
        const isInInbox = window.location.pathname === inbox;
        const hasStayed = watchPlace();
        await updateStatus({ id: target._id, status: target.status });
        if (wasOpen && isInInbox && hasStayed()) {
          navigation.go({ conversationId: target._id, view: "active" });
        }
      },
    });
  };

  const reopen = async (target: ActionTarget) => {
    const hasStayed = watchPlace();
    const isReopened = await orToast(
      () => updateStatus({ id: target._id, status: "open" }),
      "Couldn’t reopen the conversation. Try again."
    );
    if (isReopened && hasStayed()) {
      navigation.go({ conversationId: target._id, view: "active" });
    }
  };

  return { close, reopen };
}

/** Everything people do to a conversation besides writing in it. */
export function useConversationActions(options: ActionOptions) {
  const { navigation } = options;
  const assignTo = useMutation(api.support.admin.assign);
  const markUnread = useMutation(api.support.inbox.read_state.markUnread);
  const holdUnread = useSetAtom(heldUnreadAtom);

  return {
    ...useClosing(options),
    assign: (id: ConversationId, assignedTo: string | undefined) =>
      orToast(
        () => assignTo({ assignedTo, id }),
        "Couldn’t change who answers. Try again."
      ),
    copyLink: async (id: ConversationId) => {
      const { origin, pathname } = window.location;
      const query = inboxQuery({
        ...navigation,
        conversationId: id,
        isProfileOpen: false,
        isWritingEmail: false,
        owner: "everyone",
        view: "active",
      });
      await copyLink(`${origin}${pathname}${query}`);
    },
    markUnread: async (id: ConversationId) => {
      holdUnread(id);
      const isMarked = await orToast(
        () => markUnread({ conversationId: id }),
        "Couldn’t mark the conversation as unread. Try again."
      );
      if (isMarked && isLookingAt(id) && !showsBothPanes()) {
        navigation.replace({ conversationId: null });
      }
    },
  };
}

export type ConversationActions = ReturnType<typeof useConversationActions>;
