import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mockPublish = vi.fn();
const mockSchedule = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    changelog: {
      actions: { publish: "changelog:publish" },
      scheduling: { schedulePublish: "changelog:schedulePublish" },
    },
  },
}));

vi.mock("convex/react", () => ({
  useMutation: (name: string) =>
    name === "changelog:publish" ? mockPublish : mockSchedule,
}));

vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: {
    error: (message: string) => mockToastError(message),
    success: (message: string) => mockToastSuccess(message),
  },
}));

vi.mock("@/lib/analytics", () => ({ capture: vi.fn() }));

vi.mock("./publish-confirm-dialog", () => ({
  PublishConfirmDialog: ({
    alreadyAnnounced,
    linkedFeedbackCount,
    onConfirm,
    title,
  }: {
    alreadyAnnounced: boolean;
    linkedFeedbackCount: number;
    onConfirm: () => void;
    title: string;
  }) => (
    <div>
      <p>{title}</p>
      <p>{`${linkedFeedbackCount} linked`}</p>
      {alreadyAnnounced && <p>already announced</p>}
      <button onClick={onConfirm} type="button">
        Publish
      </button>
    </div>
  ),
}));

import { ReleaseListPublishDialog } from "./release-list-publish-dialog";

const release = {
  _id: "release1" as Id<"releases">,
  feedback: [{}, {}],
  notifiedAt: 1_700_000_000_000,
  title: "Dark mode",
  version: "v1.2.0",
};

function renderDialog(onClose = vi.fn()) {
  render(
    <ReleaseListPublishDialog
      onClose={onClose}
      organizationId={"org1" as Id<"organizations">}
      orgSlug="acme"
      release={release}
    />
  );
  return onClose;
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("ReleaseListPublishDialog", () => {
  it("asks before publishing and tells what the release already did", () => {
    renderDialog();

    expect(mockPublish).not.toHaveBeenCalled();
    expect(screen.getByText("2 linked")).toBeInTheDocument();
    expect(screen.getByText("already announced")).toBeInTheDocument();
  });

  it("publishes the release and completes its linked feedback once confirmed", async () => {
    mockPublish.mockResolvedValue(undefined);
    const onClose = renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mockPublish).toHaveBeenCalledWith({
      feedbackStatus: "completed",
      id: "release1",
    });
    expect(mockToastSuccess).toHaveBeenCalledWith("Release published");
  });

  it("keeps the dialog open and shows why when publishing fails", async () => {
    mockPublish.mockRejectedValue(new Error("Release not found"));
    const onClose = renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith("Release not found")
    );
    expect(onClose).not.toHaveBeenCalled();
  });
});
