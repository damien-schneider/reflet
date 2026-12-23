import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReviewPage } from "@/features/feedback/review/review-page";
import type { PendingRequest } from "@/features/feedback/review/review-reason";
import { answerWorkspace } from "@/features/feedback/testing/answer-workspace";
import { pending, SPAM } from "@/features/feedback/testing/pending";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const DARK = pending("dark");
const EXPORT = pending("export", { title: "Export to Notion" });
const APPROVE_WAITING = api.feedback.publication.approveWaiting;
const SET_STATE = api.feedback.publication.setState;

const showReview = (
  items: PendingRequest[] = [DARK, EXPORT, SPAM],
  canApprove = true
) => {
  answerWorkspace({
    approvesFirst: true,
    role: canApprove ? "owner" : "member",
  });
  answer(api.feedback.review.listPendingReview, { canApprove, items });
  answer(APPROVE_WAITING, true);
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
  resetConvex();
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
      expect(sentTo(api.feedback.actions.restore)).toEqual([{ id: "dark" }])
    );
  });

  it("brings the request back when the server refuses", async () => {
    showReview([DARK]);
    refuse(SET_STATE);
    await userEvent.click(screen.getByRole("button", { name: /^Approve$/ }));
    await waitFor(() => isAsking("Dark theme for reports"));
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("offers the way back to it when another one is on screen by then", async () => {
    showReview();
    refuse(SET_STATE);
    await userEvent.click(screen.getByRole("button", { name: /^Approve$/ }));
    /** A failure is read out on its own, so its toast is hidden from readers. */
    const goBack = await screen.findByRole("button", {
      hidden: true,
      name: "Show it",
    });
    expect(
      screen.getAllByText(
        "Couldn’t save your answer to “Dark theme for reports”. Try again."
      )
    ).not.toHaveLength(0);
    isAsking("Export to Notion");
    await userEvent.click(goBack);
    isAsking("Dark theme for reports");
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
    expect(sentTo(APPROVE_WAITING)).toEqual([
      { feedbackId: "dark" },
      { feedbackId: "export" },
    ]);
    expect(await screen.findByText("Approved 2 requests")).toBeInTheDocument();
  });

  it("keeps the ones that failed and says how many", async () => {
    showReview();
    answer(APPROVE_WAITING, ({ feedbackId }) => {
      if (feedbackId === "export") {
        throw new Error("offline");
      }
      return true;
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Approve 2, leave the spam" })
    );
    /** The toast itself, and the live region that reads it out. */
    expect(
      await screen.findAllByText(
        "Couldn’t approve 1 of 2. They still wait here."
      )
    ).not.toHaveLength(0);
    expect(await screen.findByText("Approved 1 request")).toBeInTheDocument();
    isAsking("BUY FOLLOWERS");
    expect(
      screen.getByRole("link", { name: /^Export to Notion/ })
    ).toBeVisible();
  });

  it("counts only the ones that a teammate had not answered yet", async () => {
    showReview();
    answer(APPROVE_WAITING, ({ feedbackId }) => feedbackId === "dark");
    await userEvent.click(
      screen.getByRole("button", { name: "Approve 2, leave the spam" })
    );
    expect(await screen.findByText("Approved 1 request")).toBeInTheDocument();
    expect(screen.queryByText(/^Couldn’t approve/)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(sentTo(SET_STATE)).toEqual([
      { feedbackId: "dark", state: "pending" },
    ]);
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

  it("does not say that requests go public in a private workspace", () => {
    answerWorkspace({ isPublic: false, role: "owner" });
    answer(api.feedback.review.listPendingReview, {
      canApprove: true,
      items: [],
    });
    render(<ReviewPage slug="acme" />);
    expect(
      screen.getByText(
        "New requests don’t wait for approval. The ones that look like spam land here."
      )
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
