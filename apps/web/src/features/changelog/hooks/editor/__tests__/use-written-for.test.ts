import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { act, renderHook } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { showUndoToast } from "@/components/state/undo-toast";
import { useWrittenFor } from "@/features/changelog/hooks/editor/use-written-for";
import type { WrittenForRequest } from "@/features/changelog/lib/editor/announcement";
import { toId } from "@/lib/convex-helpers";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@ctrl-ui/react/ui/toast", () => ({ toast: { error: vi.fn() } }));
vi.mock("@/components/state/undo-toast", () => ({ showUndoToast: vi.fn() }));

const { linkFeedback, unlinkFeedback } = api.changelog.feedback_links;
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

beforeEach(() => {
  vi.clearAllMocks();
  resetConvex();
});

describe("the requests a release answers", () => {
  it("creates the release before it links to it", async () => {
    saveRelease.mockResolvedValue(releaseId);
    const result = renderWrittenFor(null);
    expect(result.current.isLoading).toBe(false);
    await act(() => result.current.link([darkModeId, csvId]));
    expect(saveRelease).toHaveBeenCalledOnce();
    // A link never moves a request to another stage by itself.
    expect(sentTo(linkFeedback)).toEqual([
      { feedbackId: darkModeId, releaseId },
      { feedbackId: csvId, releaseId },
    ]);
  });

  it("says why a link failed", async () => {
    saveRelease.mockResolvedValue(releaseId);
    refuse(linkFeedback, new ConvexError("Ask an admin."));
    const result = renderWrittenFor();
    await act(() => result.current.link([darkModeId]));
    expect(toast.error).toHaveBeenCalledWith("Ask an admin.");
  });

  it("still links the others when one is refused", async () => {
    saveRelease.mockResolvedValue(releaseId);
    answer(linkFeedback, ({ feedbackId }) => {
      if (feedbackId === darkModeId) {
        throw new ConvexError("This request was merged.");
      }
      return toId("releaseFeedback", "link_csv");
    });
    const result = renderWrittenFor();
    await act(() => result.current.link([darkModeId, csvId]));
    expect(sentTo(linkFeedback)).toEqual([
      { feedbackId: darkModeId, releaseId },
      { feedbackId: csvId, releaseId },
    ]);
    expect(toast.error).toHaveBeenCalledExactlyOnceWith(
      "This request was merged."
    );
  });

  it("puts a request back with undo", async () => {
    const result = renderWrittenFor();
    await act(() => result.current.unlink(darkMode));
    expect(sentTo(unlinkFeedback)).toEqual([
      { feedbackId: darkModeId, releaseId },
    ]);
    const undo = vi.mocked(showUndoToast).mock.calls[0]?.[0];
    expect(undo?.message).toBe("“Dark mode” is no longer linked.");
    await undo?.onUndo();
    expect(sentTo(linkFeedback)).toEqual([
      { feedbackId: darkModeId, releaseId },
    ]);
  });
});
