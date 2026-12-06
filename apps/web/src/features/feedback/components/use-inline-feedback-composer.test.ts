/**
 * @vitest-environment jsdom
 */
import { act, renderHook } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { describe, expect, it, vi } from "vitest";
import { useInlineFeedbackForm } from "./use-inline-feedback-composer";

const sendIdea = async (options: {
  isMember: boolean;
  onSubmit: () => Promise<void>;
}) => {
  const { result } = renderHook(() =>
    useInlineFeedbackForm({ collapse: vi.fn(), ...options })
  );
  act(() => result.current.updateForm({ title: "Dark mode" }));
  await act(async () => {
    await result.current.handleSubmit();
  });
  return result.current;
};

describe("useInlineFeedbackForm", () => {
  it("tells a visitor their idea waits for the team before it shows", async () => {
    const composer = await sendIdea({
      isMember: false,
      onSubmit: vi.fn().mockResolvedValue(undefined),
    });

    expect(composer.confirmation).toBe(
      "Thanks, your feedback was sent. It appears on the board once the team publishes it."
    );
  });

  it("does not promise a review step to a team member", async () => {
    const composer = await sendIdea({
      isMember: true,
      onSubmit: vi.fn().mockResolvedValue(undefined),
    });

    expect(composer.confirmation).toBe("Thanks, your feedback was sent.");
  });

  it("explains a rate limit instead of blaming the connection", async () => {
    const composer = await sendIdea({
      isMember: false,
      onSubmit: vi
        .fn()
        .mockRejectedValue(new ConvexError({ kind: "RateLimited" })),
    });

    expect(composer.error).toBe(
      "You’ve sent a lot of feedback in a short time. Wait a minute, then try again."
    );
    expect(composer.confirmation).toBe("");
  });
});
