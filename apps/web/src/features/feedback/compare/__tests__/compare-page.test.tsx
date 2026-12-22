import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { act, render, screen, waitFor } from "@testing-library/react";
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
import { pretendLayout } from "@/features/feedback/testing/fakes/layout";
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
import {
  comparison,
  DARK,
  NIGHT,
  pair,
  preview,
} from "@/features/feedback/testing/pairs";
import { card } from "@/features/feedback/testing/requests";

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

const ADDRESS = "/dashboard/acme/feedback/duplicates";
const MERGE = "duplicates/merge:mergeFeedback";
const RESOLVE = "duplicates/merge:resolveDuplicate";

const OTHER = pair("p2", [
  card("notion", { title: "Export to Notion" }),
  card("wiki", { title: "Send pages to our wiki" }),
]);

const showCompare = (
  pairs: QueuedPair[],
  role: "member" | "owner" = "owner"
) => {
  answerWorkspace({ role });
  answerQuery("duplicates/merge:getPendingDuplicates", () => pairs);
  answerQuery("duplicates/merge:getMergeHistory", () => []);
  answerQuery("duplicates/compare:previewMerge", () => preview());
  answerQuery("feedback/queries:resolveId", ({ id }) => id);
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
  resetServer();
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

  it("merges, moves on to the next pair and can be taken back", async () => {
    showCompare([pair("p1"), OTHER]);
    answerMutation(MERGE, () => "merge-1");
    await press("Merge requests");
    expect(sentTo(MERGE)).toEqual([
      {
        pairId: "p1",
        sourceFeedbackId: NIGHT._id,
        targetFeedbackId: DARK._id,
      },
    ]);
    await waitFor(() =>
      expect(currentAddress()).toBe(`${ADDRESS}?a=notion&b=wiki`)
    );
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(() =>
      expect(sentTo("duplicates/merge:undoMerge")).toEqual([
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
      expect(sentTo("duplicates/merge:reopenDuplicate")).toEqual([
        { pairId: "p1" },
      ])
    );
  });

  it("stays on the pair when the server refuses", async () => {
    showCompare([pair("p1"), OTHER]);
    answerMutation(MERGE, () => {
      throw new Error("offline");
    });
    await press("Merge requests");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Merge requests" })
      ).toBeEnabled()
    );
    expect(currentAddress()).toBe(ADDRESS);
  });
});

describe("two requests picked by hand", () => {
  it("opens the one that stays after the merge", async () => {
    visit(`${ADDRESS}?a=night&b=dark`);
    answerQuery("duplicates/compare:get", () => comparison({ pairId: null }));
    showCompare([]);
    await press("Merge requests");
    await waitFor(() =>
      expect(currentAddress()).toBe("/dashboard/acme/feedback/dark")
    );
  });

  it("says so when one of them is gone", () => {
    visit(`${ADDRESS}?a=night&b=gone`);
    answerQuery("duplicates/compare:get", () => null);
    showCompare([]);
    expect(screen.getByText("These two can’t be compared")).toBeVisible();
  });
});

describe("the pairs for a member", () => {
  it("can be kept apart, not merged", () => {
    showCompare([pair("p1")], "member");
    expect(screen.getByText("Only admins can merge requests.")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Merge requests" })).toBeNull();
    expect(screen.getByRole("button", { name: "Keep separate" })).toBeEnabled();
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
