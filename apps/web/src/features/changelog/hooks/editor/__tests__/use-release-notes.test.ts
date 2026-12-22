import { toast } from "@ctrl-ui/react/ui/toast";
import type { ReleaseSource } from "@reflet/backend/convex/changelog/source";
import { act, renderHook } from "@testing-library/react";
import type { FunctionReference } from "convex/server";
import { getFunctionName } from "convex/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useReleaseNotes } from "@/features/changelog/hooks/editor/use-release-notes";
import { toId } from "@/lib/convex-helpers";

const { generateTitle, resolveSource, saveDraft } = vi.hoisted(() => ({
  generateTitle: vi.fn(),
  resolveSource: vi.fn(),
  saveDraft: vi.fn(),
}));

vi.mock("convex/react", () => ({
  useAction: (reference: FunctionReference<"action">) =>
    getFunctionName(reference).endsWith("resolveReleaseSource")
      ? resolveSource
      : generateTitle,
  useMutation: () => saveDraft,
  useQuery: () => ({ repositoryFullName: "acme/web" }),
}));
vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: vi.fn(), info: vi.fn(), success: vi.fn() },
}));
vi.mock("@/lib/analytics", () => ({ capture: vi.fn() }));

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
  resolveSource.mockResolvedValue(source);
  generateTitle.mockResolvedValue("Search that finds it");
  saveDraft.mockResolvedValue({ applied: true });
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
    expect(saveDraft).toHaveBeenCalledWith({
      description: "## Search",
      releaseId,
      source,
      title: "Search that finds it",
    });
    expect(onApplied).toHaveBeenCalledWith("## Search");
    expect(toast.success).toHaveBeenCalledWith(
      "Written from 1 of 342 commits. Read it before you publish."
    );
    expect(result.current.progress).toBeNull();
  });

  it("leaves the text of a person alone", async () => {
    saveDraft.mockResolvedValue({ applied: false });
    const result = renderNotes();
    await act(() => result.current.start());
    expect(onApplied).not.toHaveBeenCalled();
    expect(vi.mocked(toast.success).mock.lastCall?.[0]).toContain(
      "Your own text is untouched"
    );
  });

  it("works without a suggested title", async () => {
    generateTitle.mockRejectedValue(new Error("busy"));
    const result = renderNotes();
    await act(() => result.current.start());
    expect(saveDraft).toHaveBeenCalledWith(
      expect.objectContaining({ title: undefined })
    );
  });

  it("does not ask for a text when nothing changed", async () => {
    resolveSource.mockResolvedValue({ ...source, commits: [] });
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
    expect(saveDraft).not.toHaveBeenCalled();
  });

  it("stops without a trace on cancel", async () => {
    let answer: (value: ReleaseSource) => void = () => undefined;
    const reading = new Promise<ReleaseSource>((resolve) => {
      answer = resolve;
    });
    resolveSource.mockReturnValue(reading);
    const result = renderNotes();
    let run: Promise<void> | undefined;
    act(() => {
      run = result.current.start();
    });
    expect(result.current.progress?.phase).toBe("reading");
    act(() => result.current.cancel());
    expect(result.current.progress).toBeNull();
    await act(async () => {
      answer(source);
      await run;
    });
    expect(saveDraft).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
