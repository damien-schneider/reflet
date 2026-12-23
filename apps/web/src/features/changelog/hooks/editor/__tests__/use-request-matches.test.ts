import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { act, renderHook } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRequestMatches } from "@/features/changelog/hooks/editor/use-request-matches";
import { toId } from "@/lib/convex-helpers";
import { answerPart, refuse, resetConvex, sentTo } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: vi.fn(), info: vi.fn() },
}));

const { matchReleaseFeedback } = api.changelog.ai_actions;
const releaseId = toId("releases", "rel_1");
const darkMode = {
  feedbackId: toId("feedback", "dark"),
  title: "Dark mode",
  voteCount: 48,
};
const csv = {
  feedbackId: toId("feedback", "csv"),
  title: "Export to CSV",
  voteCount: 9,
};

const saveRelease = vi.fn();

const renderMatches = (linkedIds: readonly Id<"feedback">[] = []) =>
  renderHook(
    (linked: readonly Id<"feedback">[]) =>
      useRequestMatches({
        linkedIds: linked,
        saveRelease,
      }),
    { initialProps: linkedIds }
  );

const find = (...matches: (typeof csv)[]) =>
  answerPart(matchReleaseFeedback, { matches });

beforeEach(() => {
  saveRelease.mockResolvedValue(releaseId);
  resetConvex();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("requests the text seems to answer", () => {
  it("saves the text first, then suggests what it found", async () => {
    find(darkMode, csv);
    const { result } = renderMatches();
    await act(() => result.current.find("Dark mode and CSV"));
    expect(sentTo(matchReleaseFeedback)).toEqual([
      { description: "Dark mode and CSV", releaseId },
    ]);
    expect(result.current.matches).toEqual([darkMode, csv]);
    expect(result.current.isMatching).toBe(false);
  });

  it("leaves out what is linked already, also after a yes", async () => {
    find(darkMode, csv);
    const { rerender, result } = renderMatches([darkMode.feedbackId]);
    await act(() => result.current.find("Dark mode and CSV"));
    expect(result.current.matches).toEqual([csv]);
    rerender([darkMode.feedbackId, csv.feedbackId]);
    expect(result.current.matches).toEqual([]);
  });

  it("drops the one you wave away", async () => {
    find(darkMode, csv);
    const { result } = renderMatches();
    await act(() => result.current.find("Dark mode and CSV"));
    act(() => result.current.dismiss(darkMode.feedbackId));
    expect(result.current.matches).toEqual([csv]);
  });

  it("says so when nothing matches", async () => {
    find();
    const { result } = renderMatches();
    await act(() => result.current.find("Small fixes"));
    expect(toast.info).toHaveBeenCalledWith(
      "No other request matches this text"
    );
  });

  it("says why it could not look", async () => {
    refuse(matchReleaseFeedback, new ConvexError("This needs Pro."));
    const { result } = renderMatches();
    await act(() => result.current.find("Dark mode"));
    expect(toast.error).toHaveBeenCalledWith("This needs Pro.");
    expect(result.current.isMatching).toBe(false);
  });
});
