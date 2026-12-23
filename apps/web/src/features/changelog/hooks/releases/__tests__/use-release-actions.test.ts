import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { showUndoToast } from "@/components/state/undo-toast";
import { useReleaseActions } from "@/features/changelog/hooks/releases/use-release-actions";
import type { ReleaseRow } from "@/features/changelog/lib/releases/release-copy";
import { toId } from "@/lib/convex-helpers";
import { resetConvex, sentTo } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@/components/state/undo-toast", () => ({ showUndoToast: vi.fn() }));

const { cancelScheduledPublish, schedulePublish } = api.changelog.scheduling;

const scheduled: ReleaseRow = {
  announcement: {
    emailSubscribers: true,
    moveRequestsTo: null,
    notifyVoters: true,
    pushToGithub: false,
  },
  author: null,
  createdAt: 0,
  excerpt: "Search finds it.",
  hasPendingDraft: false,
  id: toId("releases", "rel_1"),
  origin: "written",
  requestCount: 0,
  scheduledPublishAt: 500,
  title: "Faster search",
  updatedAt: 0,
};

beforeEach(resetConvex);

describe("cancelling a schedule from the list", () => {
  it("brings back the day alone, so a later choice about emails stays", async () => {
    const { result } = renderHook(() => useReleaseActions());
    await act(() => result.current.cancelSchedule(scheduled));
    expect(sentTo(cancelScheduledPublish)).toEqual([{ id: scheduled.id }]);

    await vi.mocked(showUndoToast).mock.lastCall?.[0].onUndo();
    expect(sentTo(schedulePublish)).toEqual([
      { id: scheduled.id, scheduledPublishAt: 500 },
    ]);
  });
});
