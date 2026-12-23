import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { ASK_AGAIN_MS, useSideQuery } from "@/hooks/use-side-query";
import { toId } from "@/lib/convex-helpers";
import { answer, refuse, resetConvex } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { getUnreadCount } = api.notifications.queries;

beforeEach(resetConvex);

it("answers like useQuery once the server did", () => {
  const { result } = renderHook(() => useSideQuery(getUnreadCount, {}));
  expect(result.current).toEqual({ data: undefined, hasFailed: false });
  answer(getUnreadCount, 3);
  expect(result.current).toEqual({ data: 3, hasFailed: false });
});

it("hands a failure back instead of throwing it at the page", () => {
  refuse(getUnreadCount);
  const { result } = renderHook(() => useSideQuery(getUnreadCount, {}));
  expect(result.current).toEqual({ data: undefined, hasFailed: true });
});

it("asks again a little later", () => {
  vi.useFakeTimers();
  refuse(getUnreadCount);
  const { result } = renderHook(() => useSideQuery(getUnreadCount, {}));
  answer(getUnreadCount, 3);
  expect(result.current).toEqual({ data: undefined, hasFailed: true });
  act(() => vi.advanceTimersByTime(ASK_AGAIN_MS));
  expect(result.current).toEqual({ data: 3, hasFailed: false });
  vi.useRealTimers();
});

it("asks another question at once", () => {
  const { search } = api.duplicates.compare;
  const organizationId = toId("organizations", "org1");
  answer(search, ({ text }) => {
    if (text === "dark") {
      throw new Error("offline");
    }
    return [];
  });
  const { rerender, result } = renderHook(
    ({ text }) => useSideQuery(search, { organizationId, text }),
    { initialProps: { text: "dark" } }
  );
  expect(result.current.hasFailed).toBe(true);
  rerender({ text: "dark mode" });
  expect(result.current).toEqual({ data: [], hasFailed: false });
});

it("asks nothing when it is skipped", () => {
  refuse(getUnreadCount);
  const { result } = renderHook(() => useSideQuery(getUnreadCount, "skip"));
  expect(result.current).toEqual({ data: undefined, hasFailed: false });
});
