import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useSetAtom } from "jotai";
import { showUndoToast } from "@/components/state/undo-toast";
import type { InboxNavigation } from "@/features/inbox/hooks/use-inbox-location";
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
import { heldUnreadAtom } from "@/store/inbox-drafts";

/** What an action needs to know, from a row or from the open conversation. */
export interface ActionTarget extends ConversationPersonSource {
  _id: ConversationId;
  status: ConversationStatus;
}

/** Below this the list and the conversation take turns on the screen. */
const showsBothPanes = () => window.matchMedia("(min-width: 48rem)").matches;

interface ActionOptions {
  groups: readonly InboxGroup<InboxRow>[] | undefined;
  navigation: InboxNavigation;
  openId: ConversationId | null;
}

function useClosing({ groups, navigation, openId }: ActionOptions) {
  const updateStatus = useMutation(api.support.admin.updateStatus);

  const close = async (target: ActionTarget) => {
    const isOpen = target._id === openId;
    const next = showsBothPanes()
      ? nextWaiting(groups ?? [], target._id)
      : undefined;
    if (isOpen && next) {
      navigation.replace({ conversationId: next._id });
    }
    const isClosed = await orToast(
      () => updateStatus({ id: target._id, status: "closed" }),
      "Couldn't close the conversation. Try again."
    );
    if (!isClosed) {
      if (isOpen) {
        navigation.replace({ conversationId: target._id });
      }
      return;
    }
    if (isOpen && !next) {
      navigation.replace({ conversationId: null, isProfileOpen: false });
    }
    showUndoToast({
      message: `Conversation with ${shortName(target)} closed`,
      onUndo: async () => {
        await updateStatus({ id: target._id, status: target.status });
        if (isOpen) {
          navigation.go({ conversationId: target._id, view: "active" });
        }
      },
    });
  };

  const reopen = async (target: ActionTarget) => {
    const isReopened = await orToast(
      () => updateStatus({ id: target._id, status: "open" }),
      "Couldn't reopen the conversation. Try again."
    );
    if (isReopened) {
      navigation.go({ conversationId: target._id, view: "active" });
    }
  };

  return { close, reopen };
}

/** Everything people do to a conversation besides writing in it. */
export function useConversationActions(options: ActionOptions) {
  const { navigation, openId } = options;
  const assignTo = useMutation(api.support.admin.assign);
  const markUnread = useMutation(api.support.inbox.read_state.markUnread);
  const holdUnread = useSetAtom(heldUnreadAtom);

  return {
    ...useClosing(options),
    assign: (id: ConversationId, assignedTo: string | undefined) =>
      orToast(
        () => assignTo({ assignedTo, id }),
        "Couldn't change who answers. Try again."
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
      if (
        await orToast(
          () => navigator.clipboard.writeText(`${origin}${pathname}${query}`),
          "Couldn't copy the link. Copy it from the address bar."
        )
      ) {
        toast.success("Link copied");
      }
    },
    markUnread: async (id: ConversationId) => {
      holdUnread(id);
      const isMarked = await orToast(
        () => markUnread({ conversationId: id }),
        "Couldn't mark it as unread. Try again."
      );
      if (isMarked && id === openId && !showsBothPanes()) {
        navigation.replace({ conversationId: null });
      }
    },
  };
}

export type ConversationActions = ReturnType<typeof useConversationActions>;
