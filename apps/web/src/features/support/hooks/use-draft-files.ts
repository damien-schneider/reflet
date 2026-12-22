import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { SupportCredential } from "@reflet/backend/convex/support/access";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useAtomValue, useSetAtom } from "jotai";
import {
  needsNewUpload,
  postFile,
  selectFiles,
} from "@/features/support/lib/draft-files";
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

const releasePreviews = (files: readonly DraftFile[]) => {
  for (const { localUrl } of files) {
    URL.revokeObjectURL(localUrl);
  }
};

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

  const start = (file: File): DraftFile => {
    const localUrl = URL.createObjectURL(file);
    const running = upload(file);
    const settle = (state: DraftFile["state"]) => () =>
      change((current) =>
        current.map((entry) =>
          entry.localUrl === localUrl ? { ...entry, state } : entry
        )
      );
    running.then(settle("ready"), settle("failed"));
    return {
      contentType: file.type,
      file,
      filename: file.name,
      localUrl,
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
    clear: () => {
      releasePreviews(files);
      change(() => []);
    },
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
    remove: (localUrl: string) => {
      releasePreviews(files.filter((entry) => entry.localUrl === localUrl));
      change((current) =>
        current.filter((entry) => entry.localUrl !== localUrl)
      );
    },
  };
}

export type DraftFilesState = ReturnType<typeof useDraftFiles>;
