import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReviewPage } from "@/features/feedback/review/review-page";
import type { PendingRequest } from "@/features/feedback/review/review-reason";
import {
  currentAddress,
  visit,
} from "@/features/feedback/testing/fakes/navigation";
import {
  answerMutation,
  answerQuery,
  resetServer,
  sentTo,
} from "@/features/feedback/testing/fakes/server";
import { answerWorkspace } from "@/features/feedback/testing/fakes/workspace-server";
import { pending, SPAM } from "@/features/feedback/testing/pending";

vi.mock(
  "convex/react",
  async () =>
    (await import("@/features/feedback/testing/fakes/server")).convexReact
);
vi.mock(
  "next/navigation",
  async () =>
    (await import("@/features/feedback/testing/fakes/navigation"))
      .nextNavigation
);

const DARK = pending("dark");
const EXPORT = pending("export", { title: "Export to Notion" });
const SET_STATE = "feedback/publication:setState";

const showReview = (
  items: PendingRequest[] = [DARK, EXPORT, SPAM],
  canApprove = true
) => {
  answerWorkspace({
    approvesFirst: true,
    role: canApprove ? "owner" : "member",
  });
  answerQuery("feedback/review:listPendingReview", () => ({
    canApprove,
    items,
  }));
  render(
    <>
      <ReviewPage slug="acme" />
      <Toaster />
    </>
  );
};

const isAsking = (title: string) =>
  expect(screen.getByRole("heading", { level: 2, name: title })).toBeVisible();

beforeEach(() => {
  resetServer();
  visit("/dashboard/acme/feedback/review");
});

afterEach(() => {
  act(() => toast.dismiss());
});

describe("the review", () => {
  it("asks about one request at a time and says why it waits", () => {
    showReview();
    expect(
      screen.getByRole("heading", { level: 1, name: "Should people see this?" })
    ).toBeVisible();
    isAsking("Dark theme for reports");
    expect(
      screen.getByText("You approve every request before people see it.")
    ).toBeVisible();
    expect(screen.getByText("1 of 3")).toBeVisible();
  });

  it("goes to the next one as soon as it has an answer", async () => {
    showReview();
    await userEvent.click(screen.getByRole("button", { name: /^Approve$/ }));
    isAsking("Export to Notion");
    expect(sentTo(SET_STATE)).toEqual([
      { feedbackId: "dark", state: "approved" },
    ]);
    expect(
      await screen.findByText("Approved “Dark theme for reports”.")
    ).toBeInTheDocument();
  });

  it("takes an answer back", async () => {
    showReview();
    await userEvent.click(screen.getByRole("button", { name: "Keep private" }));
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(() => isAsking("Dark theme for reports"));
    expect(sentTo(SET_STATE)).toEqual([
      { feedbackId: "dark", state: "internal" },
      { feedbackId: "dark", state: "pending" },
    ]);
  });

  it("takes a rejected request out of the trash again", async () => {
    showReview();
    await userEvent.click(screen.getByRole("button", { name: "Reject" }));
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(() =>
      expect(sentTo("feedback/actions:restore")).toEqual([{ id: "dark" }])
    );
  });

  it("brings the request back when the server refuses", async () => {
    showReview();
    answerMutation(SET_STATE, () => {
      throw new Error("offline");
    });
    await userEvent.click(screen.getByRole("button", { name: /^Approve$/ }));
    await waitFor(() => isAsking("Dark theme for reports"));
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });
});

describe("the review with the keyboard", () => {
  it("answers with A, P and R and moves with J and K", async () => {
    showReview();
    await userEvent.keyboard("j");
    isAsking("Export to Notion");
    expect(currentAddress()).toBe("/dashboard/acme/feedback/review?id=export");
    await userEvent.keyboard("k");
    isAsking("Dark theme for reports");
    await userEvent.keyboard("a");
    await userEvent.keyboard("p");
    await userEvent.keyboard("r");
    expect(sentTo(SET_STATE)).toEqual([
      { feedbackId: "dark", state: "approved" },
      { feedbackId: "export", state: "internal" },
      { feedbackId: "spam", state: "rejected" },
    ]);
    expect(screen.getByText("Nothing waits for approval")).toBeVisible();
  });

  it("opens the request in the address", () => {
    visit("/dashboard/acme/feedback/review?id=spam");
    showReview();
    isAsking("BUY FOLLOWERS");
  });
});

describe("approving everything at once", () => {
  it("leaves what looks like spam", async () => {
    showReview();
    await userEvent.click(
      screen.getByRole("button", { name: "Approve 2, leave the spam" })
    );
    isAsking("BUY FOLLOWERS");
    expect(sentTo(SET_STATE)).toHaveLength(2);
    expect(await screen.findByText("Approved 2 requests.")).toBeInTheDocument();
  });

  it("keeps the ones that failed and says how many", async () => {
    showReview();
    answerMutation(SET_STATE, ({ feedbackId }) => {
      if (feedbackId === "export") {
        throw new Error("offline");
      }
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Approve 2, leave the spam" })
    );
    await waitFor(() => isAsking("Export to Notion"));
    /** The toast itself, and the live region that reads it out. */
    expect(
      await screen.findAllByText(
        "Couldn’t approve 1 of 2. They still wait here."
      )
    ).not.toHaveLength(0);
    expect(await screen.findByText("Approved 1 request.")).toBeInTheDocument();
  });
});

describe("the review for a member", () => {
  it("shows what waits, without the answers", async () => {
    showReview([DARK, EXPORT], false);
    isAsking("Dark theme for reports");
    expect(screen.queryByRole("button", { name: "Reject" })).toBeNull();
    expect(
      screen.getByText("Read only. Ask an admin to approve requests.")
    ).toBeVisible();
    await userEvent.keyboard("a");
    expect(sentTo(SET_STATE)).toEqual([]);
  });
});

describe("an empty review", () => {
  it("says what lands here", () => {
    showReview([]);
    expect(screen.getByText("Nothing waits for approval")).toBeVisible();
    expect(
      screen.getByText("New requests from outside your team land here first.")
    ).toBeVisible();
  });

  it("does not tell a stranger whether the workspace exists", () => {
    answerWorkspace({ role: null });
    render(<ReviewPage slug="acme" />);
    expect(
      screen.getByRole("heading", { name: "You can’t open this workspace" })
    ).toBeVisible();
  });
});
