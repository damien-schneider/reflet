import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReviewPage } from "@/features/feedback/review/review-page";
import type { PendingRequest } from "@/features/feedback/review/review-reason";
import { answerWorkspace } from "@/features/feedback/testing/answer-workspace";
import { pending } from "@/features/feedback/testing/pending";
import { DAY, NOW } from "@/features/feedback/testing/requests";
import { answer, resetConvex, sentTo } from "@/testing/fake-convex";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const REVIEW = "/dashboard/acme/feedback/review";
const SET_STATE = api.feedback.publication.setState;
const GONE =
  "It no longer waits for approval. It was answered, merged or removed while you read.";

const FRESH = pending("fresh", {
  createdAt: NOW,
  title: "Our API key is sk-123",
});
const DARK = pending("dark", { createdAt: NOW - DAY });
const EXPORT = pending("export", {
  createdAt: NOW - 2 * DAY,
  title: "Export to Notion",
});
const WIKI = pending("wiki", {
  createdAt: NOW - 3 * DAY,
  title: "Send pages to our wiki",
});

const queueIs = (...items: PendingRequest[]) =>
  answer(api.feedback.review.listPendingReview, { canApprove: true, items });

const openReview = (address: string, ...items: PendingRequest[]) => {
  visit(address);
  queueIs(...items);
  render(<ReviewPage slug="acme" />);
};

const shows = ({ title }: PendingRequest) =>
  expect(screen.getByRole("heading", { level: 2, name: title })).toBeVisible();

const onCard = () => within(screen.getByRole("article"));

beforeEach(() => {
  resetConvex();
  answerWorkspace({ approvesFirst: true, role: "owner" });
});
afterEach(() => {
  act(() => toast.dismiss());
});

describe("the request on screen", () => {
  it.each([REVIEW, `${REVIEW}?id=gone`])(
    "stays there when a newer one arrives at %s",
    async (address) => {
      openReview(address, DARK, EXPORT);
      queueIs(FRESH, DARK, EXPORT);
      shows(DARK);
      expect(screen.getByText("2 of 3")).toBeVisible();
      await userEvent.keyboard("a");
      expect(sentTo(SET_STATE)).toEqual([
        { feedbackId: "dark", state: "approved" },
      ]);
      shows(EXPORT);
    }
  );

  it("waits for Next after somebody else answered it", async () => {
    openReview(`${REVIEW}?id=export`, DARK, EXPORT, WIKI);
    queueIs(FRESH, DARK, WIKI);
    shows(EXPORT);
    expect(screen.getByText(GONE)).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(
      "“Export to Notion” no longer waits for approval. It was answered, merged or removed while you read."
    );
    await userEvent.keyboard("apr");
    expect(sentTo(SET_STATE)).toEqual([]);
    expect(onCard().queryByRole("button", { name: /Approve/ })).toBeNull();

    await userEvent.click(
      onCard().getByRole("button", { name: "Next request" })
    );
    shows(WIKI);
    expect(screen.queryByText(GONE)).toBeNull();
    expect(currentAddress()).toBe(`${REVIEW}?id=wiki`);
  });

  it("goes on with J, back with K, and to the newer ones at the end", async () => {
    openReview(`${REVIEW}?id=wiki`, DARK, EXPORT, WIKI);
    queueIs(DARK, EXPORT);
    await userEvent.keyboard("j");
    shows(EXPORT);
    queueIs(DARK);
    shows(EXPORT);
    await userEvent.keyboard("k");
    shows(DARK);
  });

  it("can be answered again once a teammate takes the answer back", async () => {
    openReview(REVIEW, DARK, EXPORT);
    queueIs(EXPORT);
    expect(screen.getByText(GONE)).toBeVisible();
    queueIs(DARK, EXPORT);
    expect(screen.queryByText(GONE)).toBeNull();
    await userEvent.keyboard("p");
    expect(sentTo(SET_STATE)).toEqual([
      { feedbackId: "dark", state: "internal" },
    ]);
  });

  it("stays until somebody is done when it was the last one", async () => {
    openReview(REVIEW, DARK);
    queueIs();
    shows(DARK);
    expect(screen.getByText("Nothing else waits for approval.")).toBeVisible();
    await userEvent.click(onCard().getByRole("button", { name: "Done" }));
    expect(screen.getByText("Nothing waits for approval")).toBeVisible();
  });

  it("follows a link to another one", () => {
    openReview(REVIEW, DARK, EXPORT);
    visit(`${REVIEW}?id=export`);
    shows(EXPORT);
  });
});

describe("replies on a request that waits", () => {
  it("are counted beside the button that makes them public", () => {
    openReview(
      REVIEW,
      { ...DARK, commentCount: 2 },
      { ...EXPORT, commentCount: 1 }
    );
    expect(
      onCard().getByText("Its 2 replies go public too once you approve it.")
    ).toBeVisible();
    expect(screen.getByText("Their 3 replies go public too")).toBeVisible();
  });

  it("are not counted in a private workspace, where they stay hidden", () => {
    answerWorkspace({ approvesFirst: true, isPublic: false, role: "owner" });
    openReview(
      REVIEW,
      { ...DARK, commentCount: 2 },
      { ...EXPORT, commentCount: 1 }
    );
    expect(screen.getByRole("button", { name: "Approve all 2" })).toBeVisible();
    expect(screen.queryByText(/go public/)).toBeNull();
    expect(
      screen.getByText(
        "2 requests wait for approval. Only your team sees them."
      )
    ).toBeVisible();
  });
});
