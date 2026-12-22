"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { UNTITLED_RELEASE_TITLE } from "@reflet/backend/convex/changelog/release_text";
import { useMutation } from "convex/react";
import { useRef } from "react";
import type {
  FieldEdits,
  ReleaseText,
} from "@/features/changelog/lib/editor/release-text";
import {
  editsAfter,
  hasEdits,
  toStored,
} from "@/features/changelog/lib/editor/release-text";

interface Creation {
  id: Id<"releases">;
  sent: ReleaseText;
}

export interface ReleaseWrite {
  edits: FieldEdits;
  releaseId: Id<"releases"> | null;
  text: ReleaseText;
  version: string;
}

/** Creates a release once, then only ever updates it. */
export function useReleaseWriter(
  organizationId: Id<"organizations">,
  onCreated: (id: Id<"releases">) => void
) {
  const createRelease = useMutation(api.changelog.mutations.create);
  const updateRelease = useMutation(api.changelog.mutations.update);
  const creation = useRef<Promise<Creation> | null>(null);

  const update = async (id: Id<"releases">, edits: FieldEdits) => {
    if (hasEdits(edits)) {
      await updateRelease({ id, ...toStored(edits) });
    }
    return id;
  };

  const create = async ({ text, version }: ReleaseWrite): Promise<Creation> => {
    const id = await createRelease({
      description: text.description.trim() ? text.description : undefined,
      organizationId,
      title: text.title.trim() ? text.title : UNTITLED_RELEASE_TITLE,
      version: version.trim() || undefined,
    });
    onCreated(id);
    return { id, sent: text };
  };

  const createOnce = async (write: ReleaseWrite) => {
    const started = create(write);
    creation.current = started;
    try {
      return (await started).id;
    } catch (error) {
      creation.current = null;
      throw error;
    }
  };

  return async (write: ReleaseWrite): Promise<Id<"releases">> => {
    if (write.releaseId) {
      return update(write.releaseId, write.edits);
    }
    if (creation.current) {
      const { id, sent } = await creation.current;
      return update(id, editsAfter(write.edits, sent));
    }
    return createOnce(write);
  };
}
