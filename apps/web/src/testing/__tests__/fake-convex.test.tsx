import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, renderHook, screen } from "@testing-library/react";
import {
  useConvexAuth,
  useMutation,
  usePaginatedQuery,
  useQuery,
} from "convex/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toId } from "@/lib/convex-helpers";
import {
  allSent,
  answer,
  answerPart,
  refuse,
  resetConvex,
  sentTo,
  setAuth,
} from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { getUnreadCount, markAsRead } = api.notifications.queries;
const { getBySlug } = api.organizations.queries;
const { listResponses } = api.surveys.queries;
const notificationId = toId("notifications", "n1");
const surveyId = toId("surveys", "s1");

function Unread() {
  return <p>{useQuery(getUnreadCount) ?? "Loading"}</p>;
}

beforeEach(resetConvex);

describe("a query", () => {
  it("loads until it is answered, then follows every new answer", () => {
    render(<Unread />);
    expect(screen.getByText("Loading")).toBeVisible();
    answer(getUnreadCount, 3);
    expect(screen.getByText("3")).toBeVisible();
    answer(getUnreadCount, undefined);
    expect(screen.getByText("Loading")).toBeVisible();
  });

  it("answers from its arguments, with the same object every time", () => {
    answerPart(getBySlug, ({ slug }) => ({ name: `The ${slug} team` }));
    const { rerender, result } = renderHook(() =>
      useQuery(getBySlug, { slug: "acme" })
    );
    const first = result.current;
    expect(first?.name).toBe("The acme team");
    rerender();
    expect(result.current).toBe(first);
  });

  it("is not asked when it is skipped", () => {
    const lookUp = vi.fn(() => null);
    answer(getBySlug, lookUp);
    const { result } = renderHook(() => useQuery(getBySlug, "skip"));
    expect(result.current).toBeUndefined();
    expect(lookUp).not.toHaveBeenCalled();
  });

  it("throws in the page when it is refused", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    refuse(getUnreadCount, new Error("Not yours"));
    expect(() => render(<Unread />)).toThrow("Not yours");
    vi.restoreAllMocks();
  });
});

describe("a list in pages", () => {
  const readList = () =>
    renderHook(() =>
      usePaginatedQuery(listResponses, { surveyId }, { initialNumItems: 5 })
    ).result;

  it("says how far it is", () => {
    const list = readList();
    expect(list.current.status).toBe("LoadingFirstPage");
    answer(listResponses, { continueCursor: "a", isDone: false, page: [] });
    expect(list.current.status).toBe("CanLoadMore");
    answer(listResponses, { continueCursor: "", isDone: true, page: [] });
    expect(list.current.status).toBe("Exhausted");
  });
});

describe("a mutation", () => {
  const readSender = () => renderHook(() => useMutation(markAsRead)).result;

  it("keeps what was sent and gives back null without an answer", async () => {
    const send = readSender();
    expect(await send.current({ notificationId })).toBeNull();
    expect(sentTo(markAsRead)).toEqual([{ notificationId }]);
    expect(allSent()).toEqual([
      ["notifications/queries:markAsRead", { notificationId }],
    ]);
  });

  it("is the same function on every render", () => {
    const { rerender, result } = renderHook(() => useMutation(markAsRead));
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });

  it("fails when it is refused, and still counts as sent", async () => {
    refuse(markAsRead);
    const send = readSender();
    await expect(send.current({ notificationId })).rejects.toThrow("offline");
    expect(sentTo(markAsRead)).toHaveLength(1);
  });

  it("sends the same way with an optimistic update", async () => {
    const send = readSender();
    await act(async () => {
      await send.current.withOptimisticUpdate(() => undefined)({
        notificationId,
      });
    });
    expect(sentTo(markAsRead)).toEqual([{ notificationId }]);
  });
});

it("signs somebody in and out while the page is open", () => {
  const { result } = renderHook(() => useConvexAuth());
  expect(result.current.isAuthenticated).toBe(true);
  setAuth({ isAuthenticated: false, isLoading: false });
  expect(result.current.isAuthenticated).toBe(false);
});

it("forgets everything between two tests", async () => {
  answer(getUnreadCount, 3);
  setAuth({ isAuthenticated: false, isLoading: true });
  const send = renderHook(() => useMutation(markAsRead)).result;
  await send.current({ notificationId });

  resetConvex();
  render(<Unread />);
  expect(screen.getByText("Loading")).toBeVisible();
  expect(allSent()).toEqual([]);
  const { result } = renderHook(() => useConvexAuth());
  expect(result.current).toEqual({ isAuthenticated: true, isLoading: false });
});
