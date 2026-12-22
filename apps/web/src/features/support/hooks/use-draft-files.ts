import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { SupportCredential } from "@reflet/backend/convex/support/access";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useAtomValue, useSetAtom } from "jotai";
import {
  needsNewUpload,
  selectFiles,
} from "@/features/support/lib/draft-files";
import { previewFile } from "@/lib/file-preview";
import { postFile } from "@/lib/post-file";
import type { DraftFile } from "@/store/inbox-drafts";
import { draftFilesAtom } from "@/store/inbox-drafts";

const NO_FILES: DraftFile[] = [];

interface DraftFilesOptions {
  /** Left out before the first message: there is no conversation yet. */
  conversationId?: Id<"supportConversations">;
  /**
   * How a customer without an account proves the conversation is theirs. A
   * function where that proof is only made once it is needed.
   */
  credential?: SupportCredential | (() => SupportCredential);
  organizationId: Id<"organizations">;
}

function useUpload({ credential, ...scope }: DraftFilesOptions) {
  const generateUploadUrl = useMutation(
    api.support.uploads.mutations.generateUploadUrl
  );
  return async (file: File) => {
    const proof = typeof credential === "function" ? credential() : credential;
    const url = await generateUploadUrl({ ...scope, credential: proof });
    return postFile(url, file);
  };
}

const uploadAll = (
  files: readonly DraftFile[],
  upload: (file: File) => DraftFile["upload"]
) =>
  Promise.all(
    files.map(async (entry) => ({
      filename: entry.filename,
      storageId: await (needsNewUpload(entry, Date.now())
        ? upload(entry.file)
        : entry.upload),
    }))
  );

/** Files wait with the draft: they upload at once and go out with the reply. */
export function useDraftFiles(scope: DraftFilesOptions) {
  const draftKey = scope.conversationId ?? scope.organizationId;
  const files = useAtomValue(draftFilesAtom)[draftKey] ?? NO_FILES;
  const setDrafts = useSetAtom(draftFilesAtom);
  const upload = useUpload(scope);

  const change = (update: (current: DraftFile[]) => DraftFile[]) =>
    setDrafts((drafts) => ({
      ...drafts,
      [draftKey]: update(drafts[draftKey] ?? NO_FILES),
    }));

  /** Takes them off the draft and frees their previews. */
  const drop = (dropped: readonly DraftFile[]) => {
    const previews = new Set(dropped.map(({ preview }) => preview));
    change((current) =>
      current.filter(({ preview }) => !previews.has(preview))
    );
    for (const preview of previews) {
      preview.free();
    }
  };

  const start = (file: File): DraftFile => {
    const preview = previewFile(file);
    const running = upload(file);
    const settle = (state: DraftFile["state"]) => () =>
      change((current) =>
        current.map((entry) =>
          entry.preview === preview ? { ...entry, state } : entry
        )
      );
    running.then(settle("ready"), settle("failed"));
    return {
      contentType: file.type,
      file,
      filename: file.name,
      preview,
      startedAt: Date.now(),
      state: "uploading",
      upload: running,
    };
  };

  return {
    add: (chosen: readonly File[]) => {
      const { accepted, problem } = selectFiles(chosen, files.length);
      if (problem) {
        toast.error(problem);
      }
      const started = accepted.map(start);
      change((current) => [...current, ...started]);
    },
    /** They were sent. One that was added in the meantime stays. */
    clear: () => drop(files),
    files,
    /** Waits for what is on its way and sends again what did not make it. */
    finishUploads: async () => {
      if (files.length === 0) {
        return;
      }
      try {
        return await uploadAll(files, upload);
      } catch {
        throw new ConvexError("A file didn’t upload. Remove it or try again.");
      }
    },
    remove: (previewUrl: string) =>
      drop(files.filter(({ preview }) => preview.url === previewUrl)),
  };
}

export type DraftFilesState = ReturnType<typeof useDraftFiles>;
