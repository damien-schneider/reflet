import { toast } from "@ctrl-ui/react/ui/toast";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { act, renderHook } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRequestMatches } from "@/features/changelog/hooks/editor/use-request-matches";
import { toId } from "@/lib/convex-helpers";

const { available, matchRequests } = vi.hoisted(() => ({
  available: vi.fn(),
  matchRequests: vi.fn(),
}));

vi.mock("convex/react", () => ({
  useAction: () => matchRequests,
  useQuery: (_reference: unknown, args: unknown) =>
    args === "skip" ? undefined : available(args),
}));
vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: vi.fn(), info: vi.fn() },
}));

const releaseId = toId("releases", "rel_1");
const organizationId = toId("organizations", "org_1");
const darkMode = { _id: toId("feedback", "dark"), title: "Dark mode" };
const csv = { _id: toId("feedback", "csv"), title: "Export to CSV" };

const saveRelease = vi.fn();

const renderMatches = (linkedIds: readonly Id<"feedback">[] = []) =>
  renderHook(
    (linked: readonly Id<"feedback">[]) =>
      useRequestMatches({
        linkedIds: linked,
        organizationId,
        releaseId,
        saveRelease,
      }),
    { initialProps: linkedIds }
  );

const answer = (...feedbackIds: Id<"feedback">[]) =>
  matchRequests.mockResolvedValue({
    matches: feedbackIds.map((feedbackId) => ({ feedbackId })),
  });

beforeEach(() => {
  saveRelease.mockResolvedValue(releaseId);
  available.mockReturnValue([darkMode, csv]);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("requests the text seems to answer", () => {
  it("saves the text first, then suggests what it found", async () => {
    answer(darkMode._id, csv._id);
    const { result } = renderMatches();
    await act(() => result.current.find("Dark mode and CSV"));
    expect(matchRequests).toHaveBeenCalledWith({
      description: "Dark mode and CSV",
      releaseId,
    });
    expect(result.current.matches).toEqual([darkMode, csv]);
    expect(result.current.isMatching).toBe(false);
  });

  it("leaves out what is linked already, also after a yes", async () => {
    answer(darkMode._id, csv._id);
    const { rerender, result } = renderMatches([darkMode._id]);
    await act(() => result.current.find("Dark mode and CSV"));
    expect(result.current.matches).toEqual([csv]);
    rerender([darkMode._id, csv._id]);
    expect(result.current.matches).toEqual([]);
  });

  it("drops the one you wave away", async () => {
    answer(darkMode._id, csv._id);
    const { result } = renderMatches();
    await act(() => result.current.find("Dark mode and CSV"));
    act(() => result.current.dismiss(darkMode._id));
    expect(result.current.matches).toEqual([csv]);
  });

  it("does not show a request that is no longer there", async () => {
    answer(darkMode._id, csv._id);
    available.mockReturnValue([csv]);
    const { result } = renderMatches();
    await act(() => result.current.find("Dark mode and CSV"));
    expect(result.current.matches).toEqual([csv]);
  });

  it("says so when nothing matches", async () => {
    answer();
    const { result } = renderMatches();
    await act(() => result.current.find("Small fixes"));
    expect(toast.info).toHaveBeenCalledWith(
      "No other request matches this text."
    );
    expect(available).not.toHaveBeenCalled();
  });

  it("says why it could not look", async () => {
    matchRequests.mockRejectedValue(new ConvexError("This needs Pro."));
    const { result } = renderMatches();
    await act(() => result.current.find("Dark mode"));
    expect(toast.error).toHaveBeenCalledWith("This needs Pro.");
    expect(result.current.isMatching).toBe(false);
  });
});
