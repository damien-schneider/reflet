"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import type { EditableTag, TagDraft } from "@/features/tags/tag-draft";
import { draftOf, nameProblem } from "@/features/tags/tag-draft";
import { useEdits } from "@/hooks/use-edits";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface TagFormTarget {
  /** Null for a new one. */
  tag: EditableTag | null;
  tags: readonly EditableTag[];
  workspaceId: Id<"organizations">;
}

export interface TagForm {
  change: (change: Partial<TagDraft>) => void;
  draft: TagDraft;
  isSaving: boolean;
  problem: string | null;
  save: () => Promise<void>;
}

export function useTagForm(
  { tag, tags, workspaceId }: TagFormTarget,
  onDone: () => void
): TagForm {
  const create = useMutation(api.organizations.tag_manager_actions.create);
  const update = useMutation(api.organizations.tag_manager_actions.update);
  const { change: edit, values: draft } = useEdits(draftOf(tag, tags));
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const save = async () => {
    const others = tags.filter(({ _id }) => _id !== tag?._id);
    const nameIssue = nameProblem(draft.name, others);
    setProblem(nameIssue);
    if (nameIssue) {
      return;
    }
    setIsSaving(true);
    const fields = {
      ...draft,
      description: draft.description.trim(),
      name: draft.name.trim(),
    };
    try {
      await (tag
        ? update({ ...fields, id: tag._id })
        : create({
            ...fields,
            icon: draft.icon ?? undefined,
            organizationId: workspaceId,
          }));
      onDone();
    } catch (error) {
      setProblem(
        convexErrorMessage(error, "Couldn’t save the tag. Try again.")
      );
    }
    setIsSaving(false);
  };

  return {
    change: (change) => {
      edit(change);
      setProblem(null);
    },
    draft,
    isSaving,
    problem,
    save,
  };
}
