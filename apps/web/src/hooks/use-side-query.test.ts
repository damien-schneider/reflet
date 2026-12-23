import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ASK_AGAIN_MS, useSideQuery } from "@/hooks/use-side-query";
import { toId } from "@/lib/convex-helpers";
import { answer, refuse, resetConvex } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { getUnreadCount } = api.notifications.queries;

beforeEach(resetConvex);

it("answers like useQuery once the server did", () => {
  const { result } = renderHook(() => useSideQuery(getUnreadCount, {}));
  expect(result.current).toMatchObject({
    data: undefined,
    hasFailed: false,
  });
  answer(getUnreadCount, 3);
  expect(result.current).toMatchObject({ data: 3, hasFailed: false });
});

it("hands a failure back instead of throwing it at the page", () => {
  refuse(getUnreadCount);
  const { result } = renderHook(() => useSideQuery(getUnreadCount, {}));
  expect(result.current).toMatchObject({ data: undefined, hasFailed: true });
});

it("keeps the last answer after a failure", () => {
  answer(getUnreadCount, 3);
  const { result } = renderHook(() => useSideQuery(getUnreadCount, {}));
  refuse(getUnreadCount);
  expect(result.current).toMatchObject({ data: 3, hasFailed: true });
});

describe("asking again", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    refuse(getUnreadCount);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const wait = () => act(() => vi.advanceTimersByTime(ASK_AGAIN_MS));

  it("goes on until the server answers", () => {
    const { result } = renderHook(() => useSideQuery(getUnreadCount, {}));
    wait();
    wait();
    answer(getUnreadCount, 3);
    expect(result.current.data).toBeUndefined();
    wait();
    expect(result.current).toMatchObject({ data: 3, hasFailed: false });
  });

  it("stays a failure while the next try is on its way", () => {
    const { result } = renderHook(() => useSideQuery(getUnreadCount, {}));
    answer(getUnreadCount, undefined);
    wait();
    expect(result.current.hasFailed).toBe(true);
  });

  it("does not wait when somebody knows that the server works", () => {
    const { result } = renderHook(() => useSideQuery(getUnreadCount, {}));
    answer(getUnreadCount, 3);
    act(() => result.current.askAgain());
    expect(result.current).toMatchObject({ data: 3, hasFailed: false });
  });
});

it("forgets a failure with its question", () => {
  const { search } = api.duplicates.compare;
  const organizationId = toId("organizations", "org1");
  const failFor = (word: string | null) =>
    answer(search, ({ text }) => {
      if (text === word) {
        throw new Error("offline");
      }
      return [];
    });
  failFor("dark");
  const { rerender, result } = renderHook(
    ({ text }) => useSideQuery(search, { organizationId, text }),
    { initialProps: { text: "dark" } }
  );
  expect(result.current.hasFailed).toBe(true);
  rerender({ text: "dark mode" });
  expect(result.current).toMatchObject({ data: [], hasFailed: false });
  failFor(null);
  rerender({ text: "dark" });
  expect(result.current).toMatchObject({ data: [], hasFailed: false });
});

it("asks nothing when it is skipped", () => {
  refuse(getUnreadCount);
  const { result } = renderHook(() => useSideQuery(getUnreadCount, "skip"));
  expect(result.current).toMatchObject({
    data: undefined,
    hasFailed: false,
  });
});
