import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useFollow } from "@/features/feedback/request/bar/use-follow";
import { toId } from "@/lib/convex-helpers";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { isSubscribed, toggle } = api.feedback.subscriptions;
const feedbackId = toId("feedback", "dark");

const following = () => renderHook(() => useFollow(feedbackId)).result;

beforeEach(() => {
  resetConvex();
  answer(toggle, ({ shouldFollow = false }) => {
    answer(isSubscribed, shouldFollow);
    return { subscribed: shouldFollow };
  });
});

it("says what it means, so an old state never does the opposite", async () => {
  answer(isSubscribed, true);
  const result = following();
  await act(() => result.current.toggleFollow());
  expect(sentTo(toggle)).toEqual([{ feedbackId, shouldFollow: false }]);
  expect(result.current.isFollowing).toBe(false);
});

it("follows when the state did not load, and then shows it", async () => {
  refuse(isSubscribed);
  const result = following();
  expect(result.current).toMatchObject({ isFollowing: false, isKnown: false });
  await act(() => result.current.toggleFollow());
  expect(sentTo(toggle)).toEqual([{ feedbackId, shouldFollow: true }]);
  expect(result.current).toMatchObject({ isFollowing: true, isKnown: true });
});
