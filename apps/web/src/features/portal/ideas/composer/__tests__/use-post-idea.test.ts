import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, expect, it, vi } from "vitest";
import { usePostIdea } from "@/features/portal/ideas/composer/use-post-idea";
import { refuse, resetConvex } from "@/testing/fake-convex";
import { aPortal } from "@/testing/portal-fixture";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const FULL =
  "This team isn’t taking new requests right now. Try again another day.";
const DRAFT = {
  description: "",
  email: "",
  files: [],
  title: "Print the weekly plan",
};

beforeEach(resetConvex);

it.each([
  ["a sentence of the server as it is", new ConvexError(FULL), FULL],
  [
    "a limit without a sentence in our words",
    new ConvexError({ kind: "RateLimited", name: "x", retryAfter: 1 }),
    /Wait a minute/,
  ],
  ["that the text is safe when offline", new Error("Offline"), /is safe/],
])("shows %s, and keeps the draft", async (_case, error, text) => {
  const onPosted = vi.fn();
  refuse(api.feedback.actions.createPublicOrg, error);
  const { result } = renderHook(() =>
    usePostIdea({
      onInvalid: vi.fn(),
      onPosted,
      portal: aPortal(),
      viewer: { kind: "visitor" },
    })
  );
  await act(() => result.current.post(DRAFT));

  expect(result.current.problem).toEqual({
    field: null,
    text: expect.stringMatching(text),
  });
  expect(onPosted).not.toHaveBeenCalled();
});
