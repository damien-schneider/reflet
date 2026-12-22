import { toast } from "@ctrl-ui/react/ui/toast";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { act, renderHook } from "@testing-library/react";
import type { FunctionReference } from "convex/server";
import { getFunctionName } from "convex/server";
import { ConvexError } from "convex/values";
import { afterEach, describe, expect, it, vi } from "vitest";
import { showUndoToast } from "@/components/state/undo-toast";
import { useWrittenFor } from "@/features/changelog/hooks/editor/use-written-for";
import type { WrittenForRequest } from "@/features/changelog/lib/editor/announcement";
import { toId } from "@/lib/convex-helpers";

const { linkFeedback, unlinkFeedback } = vi.hoisted(() => ({
  linkFeedback: vi.fn(),
  unlinkFeedback: vi.fn(),
}));

vi.mock("convex/react", () => ({
  useMutation: (reference: FunctionReference<"mutation">) =>
    getFunctionName(reference).endsWith(":unlinkFeedback")
      ? unlinkFeedback
      : linkFeedback,
  useQuery: () => undefined,
}));
vi.mock("@ctrl-ui/react/ui/toast", () => ({ toast: { error: vi.fn() } }));
vi.mock("@/components/state/undo-toast", () => ({ showUndoToast: vi.fn() }));

const releaseId = toId("releases", "rel_1");
const darkModeId = toId("feedback", "dark");
const csvId = toId("feedback", "csv");
const darkMode: WrittenForRequest = {
  id: darkModeId,
  isInternal: false,
  organizationStatusId: undefined,
  requesterName: null,
  semanticStatus: "open",
  title: "Dark mode",
  voteCount: 48,
};

const saveRelease = vi.fn();

const renderWrittenFor = (id: Id<"releases"> | null = releaseId) =>
  renderHook(() => useWrittenFor({ releaseId: id, saveRelease })).result;

afterEach(() => {
  vi.clearAllMocks();
});

describe("the requests a release answers", () => {
  it("creates the release before it links to it", async () => {
    saveRelease.mockResolvedValue(releaseId);
    const result = renderWrittenFor(null);
    expect(result.current.isLoading).toBe(false);
    await act(() => result.current.link([darkModeId, csvId]));
    expect(saveRelease).toHaveBeenCalledOnce();
    // A link never moves a request to another stage by itself.
    expect(linkFeedback.mock.calls).toEqual([
      [{ feedbackId: darkModeId, releaseId }],
      [{ feedbackId: csvId, releaseId }],
    ]);
  });

  it("says why a link failed", async () => {
    saveRelease.mockResolvedValue(releaseId);
    linkFeedback.mockRejectedValueOnce(new ConvexError("Ask an admin."));
    const result = renderWrittenFor();
    await act(() => result.current.link([darkModeId]));
    expect(toast.error).toHaveBeenCalledWith("Ask an admin.");
  });

  it("puts a request back with undo", async () => {
    const result = renderWrittenFor();
    await act(() => result.current.unlink(darkMode));
    expect(unlinkFeedback).toHaveBeenCalledWith({
      feedbackId: darkModeId,
      releaseId,
    });
    const undo = vi.mocked(showUndoToast).mock.calls[0]?.[0];
    expect(undo?.message).toBe("“Dark mode” is no longer linked.");
    await undo?.onUndo();
    expect(linkFeedback).toHaveBeenCalledWith({
      feedbackId: darkModeId,
      releaseId,
    });
  });
});
