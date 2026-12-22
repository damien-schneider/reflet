import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { ReleaseSource } from "@reflet/backend/convex/changelog/source";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useReleaseNotes } from "@/features/changelog/hooks/editor/use-release-notes";
import { toId } from "@/lib/convex-helpers";
import {
  answer,
  answerPart,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: vi.fn(), info: vi.fn(), success: vi.fn() },
}));
vi.mock("@/lib/analytics", () => ({ capture: vi.fn() }));

const { generateReleaseTitle } = api.changelog.ai_actions;
const { resolveReleaseSource } = api.changelog.source_actions;
const { saveGeneratedDraft } = api.changelog.release_drafts;
const releaseId = toId("releases", "rel_1");

const source: ReleaseSource = {
  baseRef: "v1.3.0",
  commits: [
    {
      author: "ada",
      date: "2026-01-01T00:00:00Z",
      fullMessage: "feat: search",
      message: "feat: search",
      sha: "a".repeat(40),
    },
  ],
  files: [],
  headRef: "v1.4.0",
  headSha: "a".repeat(40),
  pullRequests: [],
  totalCommits: 342,
};

const onApplied = vi.fn();

const renderNotes = () =>
  renderHook(() =>
    useReleaseNotes({
      onApplied,
      organizationId: toId("organizations", "org_1"),
      saveRelease: () => Promise.resolve(releaseId),
      version: "v1.4.0",
    })
  ).result;

beforeEach(() => {
  resetConvex();
  answerPart(api.integrations.github.queries.getConnection, {
    repositoryFullName: "acme/web",
  });
  answer(resolveReleaseSource, source);
  answer(generateReleaseTitle, "Search that finds it");
  answerPart(saveGeneratedDraft, { applied: true });
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(new Response("## Search")))
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("writing from commits", () => {
  it("saves the text with what it was written from", async () => {
    const result = renderNotes();
    await act(() => result.current.start());
    expect(sentTo(saveGeneratedDraft)).toEqual([
      {
        description: "## Search",
        releaseId,
        source,
        title: "Search that finds it",
      },
    ]);
    expect(onApplied).toHaveBeenCalledWith("## Search");
    expect(toast.success).toHaveBeenCalledWith(
      "Written from 1 of 342 commits. Read it before you publish."
    );
    expect(result.current.progress).toBeNull();
  });

  it("leaves the text of a person alone", async () => {
    answerPart(saveGeneratedDraft, { applied: false });
    const result = renderNotes();
    await act(() => result.current.start());
    expect(onApplied).not.toHaveBeenCalled();
    expect(vi.mocked(toast.success).mock.lastCall?.[0]).toContain(
      "Your own text is untouched"
    );
  });

  it("works without a suggested title", async () => {
    refuse(generateReleaseTitle, new Error("busy"));
    const result = renderNotes();
    await act(() => result.current.start());
    expect(sentTo(saveGeneratedDraft)).toEqual([
      expect.objectContaining({ title: undefined }),
    ]);
  });

  it("does not ask for a text when nothing changed", async () => {
    answer(resolveReleaseSource, { ...source, commits: [] });
    const result = renderNotes();
    await act(() => result.current.start());
    expect(fetch).not.toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalledOnce();
  });

  it("passes on why the writer refused, and saves nothing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          Response.json({ error: "You used all drafts." }, { status: 429 })
        )
      )
    );
    const result = renderNotes();
    await act(() => result.current.start());
    expect(toast.error).toHaveBeenCalledWith("You used all drafts.");
    expect(sentTo(saveGeneratedDraft)).toEqual([]);
  });

  it("stops without a trace on cancel", async () => {
    let finishReading: (value: ReleaseSource) => void = () => undefined;
    const reading = new Promise<ReleaseSource>((resolve) => {
      finishReading = resolve;
    });
    answer(resolveReleaseSource, () => reading);
    const result = renderNotes();
    let run: Promise<void> | undefined;
    act(() => {
      run = result.current.start();
    });
    expect(result.current.progress?.phase).toBe("reading");
    act(() => result.current.cancel());
    expect(result.current.progress).toBeNull();
    await act(async () => {
      finishReading(source);
      await run;
    });
    expect(sentTo(saveGeneratedDraft)).toEqual([]);
    expect(toast.error).not.toHaveBeenCalled();
  });
});
