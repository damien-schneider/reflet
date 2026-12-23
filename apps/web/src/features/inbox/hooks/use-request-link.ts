import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { InboxConversation } from "@/features/inbox/lib/inbox-types";
import { orToast } from "@/features/inbox/lib/or-toast";

/** Ties a conversation to the request it is about, and unties it. */
export function useRequestLink({
  _id: conversationId,
  linkedRequest,
}: Pick<InboxConversation, "_id" | "linkedRequest">) {
  const linkTo = useMutation(api.support.requests.mutations.link);
  const unlinkFrom = useMutation(api.support.requests.mutations.unlink);

  const restore = () =>
    linkedRequest
      ? linkTo({ conversationId, feedbackId: linkedRequest.id })
      : unlinkFrom({ conversationId });

  return {
    link: async (request: { id: Id<"feedback">; title: string }) => {
      const isLinked = await orToast(
        () => linkTo({ conversationId, feedbackId: request.id }),
        "Couldn’t link the request. Try again."
      );
      if (isLinked) {
        showUndoToast({
          message: `Linked to “${request.title}”`,
          onUndo: restore,
        });
      }
    },
    unlink: async () => {
      const isUnlinked = await orToast(
        () => unlinkFrom({ conversationId }),
        "Couldn’t unlink the request. Try again."
      );
      if (isUnlinked) {
        showUndoToast({ message: "Request unlinked", onUndo: restore });
      }
    },
  };
}
