import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { showUndoToast } from "@/components/state/undo-toast";
import { usePublication } from "@/features/changelog/hooks/publication/use-publication";
import { capture } from "@/lib/analytics";
import { toId } from "@/lib/convex-helpers";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));
vi.mock("@/components/state/undo-toast", () => ({ showUndoToast: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ capture: vi.fn() }));

const { publish } = api.changelog.actions;
const { cancelScheduledPublish, schedulePublish } = api.changelog.scheduling;

const releaseId = toId("releases", "rel_1");
const JAN_8 = new Date(2020, 0, 8, 9).getTime();
const announcement = {
  emailSubscribers: true,
  moveRequestsTo: null,
  notifyVoters: false,
  pushToGithub: false,
};

const saveRelease = vi.fn();
const onTitleMissing = vi.fn();

const renderPublication = (hasTitle = true) =>
  renderHook(() =>
    usePublication({
      hasTitle,
      hasVersion: true,
      onTitleMissing,
      releaseId,
      saveRelease,
    })
  ).result;

beforeEach(() => {
  vi.clearAllMocks();
  resetConvex();
});

describe("publishing", () => {
  it("saves the last words first, then publishes with the switches", async () => {
    saveRelease.mockResolvedValue(releaseId);
    const result = renderPublication();
    await act(() => result.current.publish(announcement));
    expect(saveRelease).toHaveBeenCalledOnce();
    expect(sentTo(publish)).toEqual([{ announcement, id: releaseId }]);
    expect(capture).toHaveBeenCalledWith("release_published", {
      has_version: true,
    });
  });

  it("goes to the title when there is none", async () => {
    const result = renderPublication(false);
    await act(() => result.current.publish(announcement));
    expect(onTitleMissing).toHaveBeenCalledOnce();
    expect(sentTo(publish)).toEqual([]);
  });

  it("says why it failed and lets go of the button", async () => {
    saveRelease.mockRejectedValue(new ConvexError("You are signed out."));
    const result = renderPublication();
    await act(() => result.current.publish(announcement));
    expect(toast.error).toHaveBeenCalledWith("You are signed out.");
    expect(sentTo(publish)).toEqual([]);
    expect(capture).not.toHaveBeenCalled();
    expect(result.current.isBusy).toBe(false);
  });
});

describe("a schedule", () => {
  const undo = async () => {
    const [offer] = vi.mocked(showUndoToast).mock.lastCall ?? [];
    await offer?.onUndo();
    return offer?.message;
  };

  beforeEach(() => {
    saveRelease.mockResolvedValue(releaseId);
    answer(schedulePublish, releaseId);
  });

  it("is set the moment a day is picked, with the switches, and can be undone", async () => {
    const result = renderPublication();
    await act(() =>
      result.current.schedule({ announcement, from: undefined, to: JAN_8 })
    );
    expect(sentTo(schedulePublish)).toEqual([
      { announcement, id: releaseId, scheduledPublishAt: JAN_8 },
    ]);
    expect(await undo()).toBe("Goes online on Jan 8, 2020 at 9:00 am");
    expect(sentTo(cancelScheduledPublish)).toEqual([{ id: releaseId }]);
  });

  it("goes back to the day it had when a move is undone", async () => {
    const result = renderPublication();
    await act(() =>
      result.current.schedule({ announcement, from: 500, to: JAN_8 })
    );
    expect(await undo()).toBe("Moved to Jan 8, 2020 at 9:00 am");
    expect(
      sentTo(schedulePublish).map(
        ({ scheduledPublishAt }) => scheduledPublishAt
      )
    ).toEqual([JAN_8, 500]);
    expect(sentTo(cancelScheduledPublish)).toEqual([]);
  });

  it("needs a title before a day can be picked", async () => {
    const result = renderPublication(false);
    const openCalendar = vi.fn();
    result.current.whenTitled(openCalendar);
    await act(async () =>
      result.current.schedule({ announcement, from: undefined, to: JAN_8 })
    );
    expect(openCalendar).not.toHaveBeenCalled();
    expect(onTitleMissing).toHaveBeenCalledTimes(2);
    expect(sentTo(schedulePublish)).toEqual([]);
  });

  it("tells the form why the server refused, without a promise it can’t keep", async () => {
    refuse(schedulePublish, new ConvexError("That moment has passed."));
    const result = renderPublication();
    await expect(
      result.current.setSchedule({ announcement, from: undefined, to: JAN_8 })
    ).rejects.toThrow("That moment has passed.");
    expect(showUndoToast).not.toHaveBeenCalled();
  });

  it("comes back the way it was when somebody undoes the cancel", async () => {
    const result = renderPublication();
    await act(() => result.current.cancelSchedule(500, announcement));
    expect(sentTo(cancelScheduledPublish)).toEqual([{ id: releaseId }]);
    await undo();
    expect(sentTo(schedulePublish)).toEqual([
      { announcement, id: releaseId, scheduledPublishAt: 500 },
    ]);
  });
});
