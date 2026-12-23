import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NEXT_ROUND_MS } from "@/features/feedback/review/queue/approve-all";
import { ReviewPage } from "@/features/feedback/review/review-page";
import type { PendingRequest } from "@/features/feedback/review/review-reason";
import { answerWorkspace } from "@/features/feedback/testing/answer-workspace";
import { pending, SPAM } from "@/features/feedback/testing/pending";
import { NOW } from "@/features/feedback/testing/requests";
import { answer, resetConvex, sentTo } from "@/testing/fake-convex";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const APPROVE_WAITING = api.feedback.publication.approveWaiting;

const [NEWEST, NEWER, DARK, EXPORT, WIKI, PRINT] = [
  "newest",
  "newer",
  "dark",
  "export",
  "wiki",
  "print",
].map((id, index) => pending(id, { createdAt: NOW - index, title: id }));

const queueIs = (...items: (PendingRequest | undefined)[]) =>
  answer(api.feedback.review.listPendingReview, {
    canApprove: true,
    items: items.filter((item) => item !== undefined),
  });

const openReview = (...items: Parameters<typeof queueIs>) => {
  queueIs(...items);
  render(<ReviewPage slug="acme" />);
};

const approve = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

const approvedIds = () =>
  sentTo(APPROVE_WAITING).map(({ feedbackId }) => feedbackId);

beforeEach(() => {
  resetConvex();
  visit("/dashboard/acme/feedback/review");
  answerWorkspace({ approvesFirst: true, role: "owner" });
  answer(APPROVE_WAITING, true);
});
afterEach(() => {
  act(() => toast.dismiss());
});

describe("approving everything that waits", () => {
  it("leaves the requests that came while somebody was reading", async () => {
    openReview(DARK, EXPORT);
    expect(screen.getByRole("button", { name: "Approve all 2" })).toBeVisible();
    queueIs(NEWER, DARK, EXPORT, SPAM);
    await approve("Approve 2, leave the rest");
    expect(approvedIds()).toEqual(["dark", "export"]);
  });

  it("offers those next, and again leaves what comes after them", async () => {
    openReview(DARK, EXPORT);
    queueIs(NEWER, DARK, EXPORT, WIKI);
    await approve("Approve 2, leave the rest");
    expect(screen.getByRole("button", { name: "Approve all 2" })).toBeVisible();
    queueIs(NEWEST, NEWER, WIKI);
    await approve("Approve 2, leave the rest");
    expect(approvedIds()).toEqual(["dark", "export", "newer", "wiki"]);
  });

  it("starts to offer them when a second one arrives", () => {
    openReview(DARK);
    expect(
      screen.queryByRole("button", { name: /^Approve \w+ \d/ })
    ).toBeNull();
    queueIs(NEWER, DARK);
    expect(screen.getByRole("button", { name: "Approve all 2" })).toBeVisible();
  });

  it("leaves for a moment when a teammate answers what it offered", () => {
    vi.useFakeTimers();
    const button = () =>
      screen.queryByRole("button", { name: /^Approve \w+ \d/ });
    openReview(DARK, EXPORT);
    queueIs(NEWEST, NEWER, DARK, WIKI);
    expect(button()).toBeNull();
    act(() => vi.advanceTimersByTime(NEXT_ROUND_MS));
    expect(button()).toHaveTextContent("Approve all 4");
    vi.useRealTimers();
  });

  it("goes on with the next page of a long queue", async () => {
    let left = [NEWEST, NEWER, DARK, EXPORT, WIKI, PRINT];
    const showPage = () => queueIs(...left.slice(0, 3));
    answer(APPROVE_WAITING, ({ feedbackId }) => {
      left = left.filter((request) => request?._id !== feedbackId);
      showPage();
      return true;
    });
    showPage();
    render(<ReviewPage slug="acme" />);
    await approve("Approve all 3");
    expect(approvedIds()).toEqual(["newest", "newer", "dark"]);
    await approve("Approve all 3");
    expect(screen.getByText("Nothing waits for approval")).toBeVisible();
  });
});
