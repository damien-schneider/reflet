"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type {
  RequestId,
  WorkspaceTag,
} from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface TaggedRequest {
  _id: RequestId;
  tags: readonly Pick<WorkspaceTag, "_id">[];
}

const hasTag = ({ tags }: TaggedRequest, tag: Pick<WorkspaceTag, "_id">) =>
  tags.some(({ _id }) => _id === tag._id);

/** Puts a tag on one or many requests, or takes it off. Admins only. */
export function useChangeTags() {
  const add = useMutation(api.feedback.tag_mutations.addToFeedback);
  const remove = useMutation(api.feedback.tag_mutations.removeFromFeedback);

  return async (
    requests: readonly TaggedRequest[],
    tag: Pick<WorkspaceTag, "_id" | "name">,
    isOn: boolean
  ): Promise<void> => {
    const change = isOn ? add : remove;
    const affected = requests.filter(
      (request) => hasTag(request, tag) !== isOn
    );
    try {
      await Promise.all(
        affected.map(({ _id }) => change({ feedbackId: _id, tagId: tag._id }))
      );
    } catch (error) {
      toast.error(
        convexErrorMessage(
          error,
          `Couldn’t change the tag ${tag.name}. Try again.`
        )
      );
    }
  };
}
