import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { ComparePage } from "@/features/feedback/compare/compare-page";
import type { QueuedPair } from "@/features/feedback/compare/pair/merge-direction";
import { answerWorkspace } from "@/features/feedback/testing/answer-workspace";
import {
  comparison,
  DARK,
  NIGHT,
  pair,
  preview,
} from "@/features/feedback/testing/pairs";
import { card } from "@/features/feedback/testing/requests";
import { toId } from "@/lib/convex-helpers";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const ADDRESS = "/dashboard/acme/feedback/duplicates";
const MERGE = api.duplicates.merge.mergeFeedback;
const RESOLVE = api.duplicates.merge.resolveDuplicate;

const OTHER = pair("p2", [
  card("notion", { title: "Export to Notion" }),
  card("wiki", { title: "Send pages to our wiki" }),
]);

const showCompare = (
  pairs: QueuedPair[],
  role: "member" | "owner" = "owner",
  isPublic = true
) => {
  answerWorkspace({ isPublic, role });
  answer(api.duplicates.merge.getPendingDuplicates, pairs);
  answer(api.duplicates.merge.getMergeHistory, []);
  answer(api.duplicates.compare.previewMerge, preview());
  answer(api.feedback.queries.resolveId, ({ id }) => toId("feedback", id));
  render(
    <>
      <ComparePage slug="acme" />
      <Toaster />
    </>
  );
};

const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

beforeAll(pretendLayout);
beforeEach(() => {
  resetConvex();
  visit(ADDRESS);
});
afterEach(() => {
  act(() => toast.dismiss());
});

describe("two requests that read alike", () => {
  it("says what merging does before anybody decides", () => {
    showCompare([pair("p1"), OTHER]);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Are these the same request?",
      })
    ).toBeVisible();
    expect(screen.getByText("1 of 2 pairs")).toBeVisible();
    const outcome = screen.getByRole("region", { name: "After merging" });
    expect(outcome).toHaveTextContent("Dark theme for reports");
    expect(outcome).toHaveTextContent("5 votes");
    expect(outcome).toHaveTextContent(
      "1 vote moves in. 1 person voted on both and counts once."
    );
    expect(outcome).toHaveTextContent("Its 2 replies don’t move.");
  });

  it("says which one people outside the team cannot see", async () => {
    const waiting = card("night", {
      publication: "pending",
      title: NIGHT.title,
    });
    showCompare([pair("p1", [waiting, DARK])]);
    const cardOf = (name: string) =>
      within(screen.getByRole("article", { name }));
    const moves = cardOf(`Merges in: ${NIGHT.title}`);
    expect(moves.getByText("Waiting for approval")).toBeVisible();
    const stays = cardOf(`Stays: ${DARK.title}`);
    expect(stays.queryByText("Waiting for approval")).toBeNull();
    const outcome = screen.getByRole("region", { name: "After merging" });
    expect(outcome).not.toHaveTextContent("waits for approval");
    await press("Swap");
    expect(outcome).toHaveTextContent(
      "It still waits for approval, so only your team can open it until then."
    );
  });

  it("does not say that others see it in a private workspace", async () => {
    const suggestion = { because: "public", stays: DARK._id } as const;
    const waiting = { ...NIGHT, publication: "pending" } as const;
    const read = { ...pair("p1", [waiting, DARK]), suggestion };
    showCompare([read], "owner", false);
    expect(screen.getByText("Approved already")).toBeVisible();
    await press("Swap");
    expect(
      screen.getByText(
        "It still waits for approval. Only your team can open it."
      )
    ).toBeVisible();
  });

  it("merges, moves on to the next pair and can be taken back", async () => {
    showCompare([pair("p1"), OTHER]);
    answer(MERGE, toId("mergeHistory", "merge-1"));
    await press("Merge requests");
    expect(sentTo(MERGE)).toEqual([
      {
        pairId: "p1",
        sourceFeedbackId: NIGHT._id,
        targetFeedbackId: DARK._id,
      },
    ]);
    await waitFor(() =>
      expect(currentAddress()).toBe(`${ADDRESS}?a=notion&b=wiki&queue=1`)
    );
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(() =>
      expect(sentTo(api.duplicates.merge.undoMerge)).toEqual([
        { mergeId: "merge-1" },
      ])
    );
  });

  it("merges the other way round after a swap", async () => {
    showCompare([pair("p1")]);
    await press("Swap");
    await press("Merge requests");
    expect(sentTo(MERGE)).toEqual([
      {
        pairId: "p1",
        sourceFeedbackId: DARK._id,
        targetFeedbackId: NIGHT._id,
      },
    ]);
  });

  it("remembers that they are not the same", async () => {
    showCompare([pair("p1"), OTHER]);
    await press("Keep separate");
    expect(sentTo(RESOLVE)).toEqual([{ action: "reject", pairId: "p1" }]);
    expect(
      await screen.findByText("Kept separate. Reflet won’t pair them again.")
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() =>
      expect(sentTo(api.duplicates.merge.reopenDuplicate)).toEqual([
        { pairId: "p1" },
      ])
    );
  });

  it("stays on the pair when the server refuses", async () => {
    showCompare([pair("p1"), OTHER]);
    refuse(MERGE);
    await press("Merge requests");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Merge requests" })
      ).not.toHaveAttribute("aria-disabled", "true")
    );
    expect(currentAddress()).toBe(ADDRESS);
  });
});

describe("two requests picked by hand", () => {
  it("opens the one that stays after the merge", async () => {
    visit(`${ADDRESS}?a=night&b=dark`);
    answer(api.duplicates.compare.get, comparison({ pairId: null }));
    showCompare([]);
    await press("Merge requests");
    await waitFor(() =>
      expect(currentAddress()).toBe("/dashboard/acme/feedback/dark")
    );
  });

  it("goes back to the request also when Reflet paired them before", async () => {
    visit(`${ADDRESS}?a=night&b=dark`);
    showCompare([OTHER, pair("p1")]);
    await press("Merge requests");
    await waitFor(() =>
      expect(currentAddress()).toBe("/dashboard/acme/feedback/dark")
    );
  });

  it("says so when one of them is gone", () => {
    visit(`${ADDRESS}?a=night&b=gone`);
    answer(api.duplicates.compare.get, null);
    showCompare([]);
    expect(screen.getByText("These two can’t be compared")).toBeVisible();
  });
});

describe("the pairs for a member", () => {
  it("can be kept apart, not merged", () => {
    showCompare([pair("p1")], "member");
    expect(screen.getByText("Only admins can merge requests.")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Merge requests" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Keep separate" })
    ).not.toHaveAttribute("aria-disabled", "true");
  });
});

describe("no pairs", () => {
  it("says how to merge two by hand", () => {
    showCompare([]);
    expect(
      screen.getByText("No two requests read alike right now")
    ).toBeVisible();
    expect(
      screen.getByText(
        "To merge two yourself, open one and choose Merge a duplicate."
      )
    ).toBeVisible();
  });
});
