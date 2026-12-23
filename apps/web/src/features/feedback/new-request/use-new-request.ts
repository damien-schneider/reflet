"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import type { DraftStage } from "@/features/feedback/new-request/request-draft";
import { askerName } from "@/features/feedback/new-request/request-draft";
import type { RequestDraft } from "@/features/feedback/new-request/use-request-draft";
import { useRequestDraft } from "@/features/feedback/new-request/use-request-draft";
import { requestHref } from "@/features/feedback/workspace/request-links";
import type {
  RequestCard,
  RequestId,
  WorkspaceRef,
} from "@/features/feedback/workspace/types";

interface NewRequestOptions {
  onDone: () => void;
  startStage?: DraftStage;
  workspace: WorkspaceRef;
}

export interface NewRequest
  extends Pick<
    RequestDraft,
    "change" | "discard" | "draft" | "isSaving" | "problem"
  > {
  /** Counts the customer on a request that is there already. */
  addAskerTo: (request: Pick<RequestCard, "_id" | "title">) => Promise<void>;
  save: () => Promise<void>;
}

/** The dialog closes once the request is there, and offers the way to it. */
export function useNewRequest({
  onDone,
  startStage,
  workspace,
}: NewRequestOptions): NewRequest {
  const router = useRouter();
  const addForCustomer = useMutation(api.feedback.votes.addForCustomer);
  const { finish, send, ...written } = useRequestDraft({
    organizationId: workspace.id,
    place: workspace.id,
    startStage,
  });
  const { asker } = written.draft;

  const leave = (requestId: RequestId | null, message: string) => {
    if (requestId) {
      onDone();
      toast.success(message, {
        actionProps: {
          children: "Open",
          onClick: () => router.push(requestHref(workspace.slug, requestId)),
        },
      });
    }
  };

  const addAskerTo: NewRequest["addAskerTo"] = async ({ _id, title }) => {
    if (asker) {
      const requestId = await finish(async () => {
        await addForCustomer({ feedbackId: _id, onBehalfOf: asker.target });
        return _id;
      });
      leave(requestId, `${askerName(asker)} counts for ${title} now`);
    }
  };

  const save = async () => {
    leave(
      await send(),
      asker ? `Added for ${askerName(asker)}` : "Request added"
    );
  };

  return { ...written, addAskerTo, save };
}
