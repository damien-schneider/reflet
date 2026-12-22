"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useAction, useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import type { NotesPhase } from "@/features/changelog/lib/editor/release-notes";
import {
  commitCountText,
  hasMaterial,
  ReleaseNotesError,
  streamReleaseNotes,
} from "@/features/changelog/lib/editor/release-notes";
import { capture } from "@/lib/analytics";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface UseReleaseNotesOptions {
  /** The notes became the text of the release. */
  onApplied: (description: string) => void;
  organizationId: Id<"organizations">;
  saveRelease: () => Promise<Id<"releases">>;
  version: string;
}

interface NotesProgress {
  phase: NotesPhase;
  text: string;
}

const problemText = (error: unknown): string =>
  error instanceof ReleaseNotesError
    ? error.message
    : convexErrorMessage(error, "Couldn’t write the notes. Try again.");

/** Reads the changes, streams the notes, then saves them next to the text. */
function useNotesWriter(
  { onApplied, organizationId, saveRelease, version }: UseReleaseNotesOptions,
  repositoryName: string | undefined
) {
  const resolveSource = useAction(
    api.changelog.source_actions.resolveReleaseSource
  );
  const generateTitle = useAction(
    api.changelog.ai_actions.generateReleaseTitle
  );
  const saveDraft = useMutation(
    api.changelog.release_drafts.saveGeneratedDraft
  );

  return async (
    signal: AbortSignal,
    onProgress: (progress: NotesProgress) => void
  ) => {
    const releaseId = await saveRelease();
    const tag = version.trim() || undefined;
    const source = await resolveSource({ releaseId, version: tag });
    signal.throwIfAborted();
    if (!hasMaterial(source)) {
      toast.info("Nothing changed on GitHub since the last release.");
      return;
    }

    onProgress({ phase: "writing", text: "" });
    const description = await streamReleaseNotes(
      { organizationId, releaseId, repositoryName, source, version: tag },
      signal,
      (text) => onProgress({ phase: "writing", text })
    );

    onProgress({ phase: "saving", text: description });
    const title = await generateTitle({
      description,
      releaseId,
      version: tag,
    }).catch(() => undefined);
    signal.throwIfAborted();

    const { applied } = await saveDraft({
      description,
      releaseId,
      source,
      title,
    });
    capture("ai_release_notes_generated");
    const commits = commitCountText(source.commits.length, source.totalCommits);
    if (applied) {
      onApplied(description);
    }
    toast.success(
      applied
        ? `Written from ${commits}. Read it before you publish.`
        : `Written from ${commits}. Your own text is untouched, compare the two.`
    );
  };
}

export function useReleaseNotes(options: UseReleaseNotesOptions) {
  const connection = useQuery(api.integrations.github.queries.getConnection, {
    organizationId: options.organizationId,
  });
  const repository = connection?.repositoryFullName;
  const writeNotes = useNotesWriter(options, repository);
  const [progress, setProgress] = useState<NotesProgress | null>(null);
  const running = useRef<AbortController | null>(null);

  useEffect(() => () => running.current?.abort(), []);

  const start = async () => {
    const controller = new AbortController();
    running.current = controller;
    setProgress({ phase: "reading", text: "" });
    const showProgress = (next: NotesProgress | null) => {
      if (!controller.signal.aborted) {
        setProgress(next);
      }
    };
    try {
      await writeNotes(controller.signal, showProgress);
    } catch (error) {
      if (!controller.signal.aborted) {
        toast.error(problemText(error));
      }
    }
    showProgress(null);
  };

  return {
    /** Gives the page back at once, whatever is still on its way. */
    cancel: () => {
      running.current?.abort();
      setProgress(null);
    },
    /** Null until it is known, and for a workspace without GitHub. */
    connection: connection ?? null,
    progress,
    repository,
    start,
  };
}

export type ReleaseNotes = ReturnType<typeof useReleaseNotes>;
