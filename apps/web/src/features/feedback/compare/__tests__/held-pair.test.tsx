import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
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
import {
  answer,
  answerLater,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { currentAddress, router, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const ADDRESS = "/dashboard/acme/feedback/duplicates";
const QUEUED = `${ADDRESS}?a=night&b=dark&queue=1`;
const PICKED = `${ADDRESS}?a=night&b=dark`;
const MERGE = api.duplicates.merge.mergeFeedback;
const GONE =
  "These two were merged, kept apart or removed while you read. They no longer wait for an answer.";

const FOUND = pair("p1");
const OTHER = pair("p2", [
  card("notion", { title: "Export to Notion" }),
  card("wiki", { title: "Send pages to our wiki" }),
]);

/** What Reflet would keep by now, after a teammate changed one of the two. */
const nowKeeping = (stays: typeof DARK): QueuedPair => ({
  ...FOUND,
  suggestion: { because: "public", stays: stays._id },
});

const queueIs = (...pairs: QueuedPair[]) =>
  answer(api.duplicates.merge.getPendingDuplicates, pairs);

const openCompare = (address: string, ...pairs: QueuedPair[]) => {
  visit(address);
  queueIs(...pairs);
  render(<ComparePage slug="acme" />);
};

const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

const keeps = (title: string) =>
  expect(
    screen.getByRole("article", { name: `Stays: ${title}` })
  ).toBeVisible();

beforeAll(pretendLayout);
beforeEach(() => {
  resetConvex();
  answerWorkspace({ role: "owner" });
  answer(api.duplicates.merge.getMergeHistory, []);
  answer(api.duplicates.compare.previewMerge, preview());
  answer(api.duplicates.compare.get, null);
  answer(api.feedback.queries.resolveId, ({ id }) => toId("feedback", id));
  answer(MERGE, toId("mergeHistory", "merge-1"));
});
afterEach(() => {
  act(() => toast.dismiss());
});

describe("the request that stays", () => {
  it("is still the one somebody chose when the suggestion changes", async () => {
    openCompare(ADDRESS, FOUND);
    await press("Swap");
    keeps(NIGHT.title);
    queueIs(nowKeeping(NIGHT));
    keeps(NIGHT.title);
    expect(screen.getByText("Everyone sees it")).toBeVisible();
    await press("Merge requests");
    expect(sentTo(MERGE)).toEqual([
      { pairId: "p1", sourceFeedbackId: "dark", targetFeedbackId: "night" },
    ]);
  });

  it("does not trade places under somebody who agrees with it", async () => {
    openCompare(ADDRESS, FOUND);
    queueIs(nowKeeping(NIGHT));
    keeps(DARK.title);
    expect(screen.queryByText("Everyone sees it")).toBeNull();
    await press("Merge requests");
    expect(sentTo(MERGE)).toEqual([
      { pairId: "p1", sourceFeedbackId: "night", targetFeedbackId: "dark" },
    ]);
  });

  it("stays chosen when Reflet pairs two that were picked by hand", async () => {
    answer(api.duplicates.compare.get, comparison({ pairId: null }));
    openCompare(PICKED);
    await press("Swap");
    queueIs(pair("p1", [DARK, NIGHT]));
    keeps(NIGHT.title);
  });

  it("stays chosen when a teammate keeps the two apart", async () => {
    openCompare(PICKED, FOUND);
    await press("Swap");
    answer(api.duplicates.compare.get, undefined);
    queueIs();
    keeps(NIGHT.title);
    answer(api.duplicates.compare.get, comparison());
    keeps(NIGHT.title);
  });
});

describe("the pair on screen", () => {
  it("stays there when a closer one is found", async () => {
    openCompare(ADDRESS, FOUND);
    queueIs(OTHER, FOUND);
    keeps(DARK.title);
    expect(screen.getByText("2 of 2 pairs")).toBeVisible();
    await press("Merge requests");
    expect(sentTo(MERGE)).toEqual([
      { pairId: "p1", sourceFeedbackId: "night", targetFeedbackId: "dark" },
    ]);
  });

  it.each([ADDRESS, QUEUED])(
    "waits for Next after somebody else settled it at %s",
    async (address) => {
      openCompare(address, FOUND, OTHER);
      queueIs(OTHER);
      keeps(DARK.title);
      expect(screen.getByText(GONE)).toBeVisible();
      for (const name of ["Merge requests", "Keep separate", "Swap"]) {
        expect(screen.queryByRole("button", { name })).toBeNull();
      }
      await press("Next pair");
      expect(currentAddress()).toBe(`${ADDRESS}?a=notion&b=wiki&queue=1`);
      expect(screen.queryByText(GONE)).toBeNull();
      expect(
        screen.getByRole("button", { name: "Merge requests" })
      ).toBeVisible();
    }
  );

  it("can be answered again once a teammate takes that back", () => {
    openCompare(ADDRESS, FOUND, OTHER);
    queueIs(OTHER);
    queueIs(OTHER, FOUND);
    keeps(DARK.title);
    expect(screen.queryByText(GONE)).toBeNull();
  });

  it.each([ADDRESS, QUEUED])(
    "stays until somebody is done when it was the last one at %s",
    async (address) => {
      openCompare(address, FOUND);
      queueIs();
      expect(screen.getByText(GONE)).toBeVisible();
      expect(
        screen.getByText("No other two requests read alike right now.")
      ).toBeVisible();
      await press("Done");
      expect(
        screen.getByText("No two requests read alike right now")
      ).toBeVisible();
    }
  );

  it("is not gone for whoever is merging it", async () => {
    const finish = answerLater(MERGE);
    openCompare(ADDRESS, FOUND);
    await press("Merge requests");
    queueIs();
    keeps(DARK.title);
    expect(screen.queryByText(GONE)).toBeNull();
    await finish(toId("mergeHistory", "merge-1"));
    expect(
      screen.getByText("No two requests read alike right now")
    ).toBeVisible();
  });

  it("stays after the merge until the page has moved on", async () => {
    openCompare(QUEUED, FOUND);
    router.replace.mockImplementationOnce(() => undefined);
    await press("Merge requests");
    queueIs();
    expect(router.replace).toHaveBeenCalledWith(ADDRESS);
    keeps(DARK.title);
    expect(screen.queryByText(GONE)).toBeNull();
    visit(ADDRESS);
    expect(
      screen.getByText("No two requests read alike right now")
    ).toBeVisible();
  });

  it("says so when a teammate was faster", async () => {
    openCompare(ADDRESS, FOUND, OTHER);
    refuse(MERGE);
    await press("Merge requests");
    queueIs(OTHER);
    await waitFor(() => expect(screen.getByText(GONE)).toBeVisible());
  });
});
