import { toast } from "@ctrl-ui/react/ui/toast";
import { act, renderHook } from "@testing-library/react";
import type { FunctionReference } from "convex/server";
import { getFunctionName } from "convex/server";
import { ConvexError } from "convex/values";
import { afterEach, describe, expect, it, vi } from "vitest";
import { showUndoToast } from "@/components/state/undo-toast";
import { usePublication } from "@/features/changelog/hooks/publication/use-publication";
import { capture } from "@/lib/analytics";
import { toId } from "@/lib/convex-helpers";

const { mutations } = vi.hoisted(() => ({
  mutations: new Map<string, ReturnType<typeof vi.fn>>(),
}));

vi.mock("convex/react", () => ({
  useMutation: (reference: FunctionReference<"mutation">) => {
    const name = getFunctionName(reference);
    const mutation = mutations.get(name) ?? vi.fn();
    mutations.set(name, mutation);
    return mutation;
  },
}));
vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));
vi.mock("@/components/state/undo-toast", () => ({ showUndoToast: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ capture: vi.fn() }));

const PUBLISH = "changelog/actions:publish";
const SCHEDULE = "changelog/scheduling:schedulePublish";
const CANCEL = "changelog/scheduling:cancelScheduledPublish";

const releaseId = toId("releases", "rel_1");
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

afterEach(() => {
  vi.clearAllMocks();
  mutations.clear();
});

describe("publishing", () => {
  it("saves the last words first, then publishes with the switches", async () => {
    saveRelease.mockResolvedValue(releaseId);
    const result = renderPublication();
    await act(() => result.current.publish(announcement));
    expect(saveRelease).toHaveBeenCalledOnce();
    expect(mutations.get(PUBLISH)).toHaveBeenCalledWith({
      announcement,
      id: releaseId,
    });
    expect(capture).toHaveBeenCalledWith("release_published", {
      has_version: true,
    });
  });

  it("goes to the title when there is none", async () => {
    const result = renderPublication(false);
    await act(() => result.current.publish(announcement));
    expect(onTitleMissing).toHaveBeenCalledOnce();
    expect(mutations.get(PUBLISH)).not.toHaveBeenCalled();
  });

  it("says why it failed and lets go of the button", async () => {
    saveRelease.mockRejectedValue(new ConvexError("You are signed out."));
    const result = renderPublication();
    await act(() => result.current.publish(announcement));
    expect(toast.error).toHaveBeenCalledWith("You are signed out.");
    expect(mutations.get(PUBLISH)).not.toHaveBeenCalled();
    expect(capture).not.toHaveBeenCalled();
    expect(result.current.isBusy).toBe(false);
  });
});

describe("a schedule", () => {
  it("keeps the switches with the day", async () => {
    saveRelease.mockResolvedValue(releaseId);
    const result = renderPublication();
    await act(() => result.current.schedule(500, announcement));
    expect(mutations.get(SCHEDULE)).toHaveBeenCalledWith({
      announcement,
      id: releaseId,
      scheduledPublishAt: 500,
    });
  });

  it("comes back the way it was when somebody undoes the cancel", async () => {
    const result = renderPublication();
    await act(() => result.current.cancelSchedule(500, announcement));
    expect(mutations.get(CANCEL)).toHaveBeenCalledWith({ id: releaseId });
    const [offer] = vi.mocked(showUndoToast).mock.lastCall ?? [];
    await offer?.onUndo();
    expect(mutations.get(SCHEDULE)).toHaveBeenCalledWith({
      announcement,
      id: releaseId,
      scheduledPublishAt: 500,
    });
  });
});
