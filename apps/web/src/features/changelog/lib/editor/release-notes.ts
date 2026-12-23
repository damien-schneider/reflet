import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { ReleaseSource } from "@reflet/backend/convex/changelog/source";
import { z } from "zod";
import { countOf, countText } from "@/lib/count-words";

export type NotesPhase = "reading" | "saving" | "writing";

export const PHASE_LABELS: Record<NotesPhase, string> = {
  reading: "Reading what changed on GitHub…",
  saving: "Saving the draft…",
  writing: "Writing…",
};

interface NotesRequest {
  organizationId: Id<"organizations">;
  releaseId: Id<"releases">;
  repositoryName?: string;
  source: ReleaseSource;
  version?: string;
}

/** A refusal the route explained, e.g. the limit of generations. */
export class ReleaseNotesError extends Error {}

const refusalSchema = z.object({ error: z.string() });

const UNKNOWN_PROBLEM = "Couldn’t write the notes. Try again.";

async function readRefusal(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  const refusal = refusalSchema.safeParse(body);
  return refusal.success ? refusal.data.error : UNKNOWN_PROBLEM;
}

/** Streams the notes and hands over the whole text with every piece. */
export async function streamReleaseNotes(
  request: NotesRequest,
  signal: AbortSignal,
  onText: (text: string) => void
): Promise<string> {
  const response = await fetch("/api/ai/generate-release-notes", {
    body: JSON.stringify(request),
    headers: { "Content-Type": "application/json" },
    method: "POST",
    signal,
  });
  if (!(response.ok && response.body)) {
    throw new ReleaseNotesError(await readRefusal(response));
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      return text;
    }
    text += decoder.decode(value, { stream: true });
    onText(text);
  }
}

/** Something to write about: a commit, a pull request or a note. */
export const hasMaterial = ({
  commits,
  maintainerNotes,
  pullRequests,
}: ReleaseSource): boolean =>
  commits.length > 0 || pullRequests.length > 0 || Boolean(maintainerNotes);

/** "24 commits", or "24 of 310 commits" when only the newest were read. */
export function commitCountText(used: number, total: number): string {
  const commits = countOf(total, "commit");
  return total > used ? `${countText(used)} of ${commits}` : commits;
}
