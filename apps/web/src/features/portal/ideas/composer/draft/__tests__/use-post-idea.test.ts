import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePostIdea } from "@/features/portal/ideas/composer/draft/use-post-idea";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { toId } from "@/lib/convex-helpers";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";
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

const ADA: PortalViewer = {
  isAdmin: false,
  isEmailVerified: true,
  isTeam: false,
  kind: "person",
  person: { avatarUrl: null, email: "ada@acme.example", name: "Ada" },
};

const composer = (viewer: PortalViewer) => {
  const onInvalid = vi.fn();
  const onPosted = vi.fn();
  const { result } = renderHook(() =>
    usePostIdea({ onInvalid, onPosted, portal: aPortal(), viewer })
  );
  return { onInvalid, onPosted, result };
};

const { createPublicOrg } = api.feedback.actions;
const { create } = api.feedback.mutations;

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
  refuse(createPublicOrg, error);
  const { onPosted, result } = composer({ kind: "visitor" });
  await act(() => result.current.post(DRAFT));

  expect(result.current.problem).toEqual({
    field: null,
    text: expect.stringMatching(text),
  });
  expect(onPosted).not.toHaveBeenCalled();
});

describe("half an email address in the draft", () => {
  const half = { ...DRAFT, email: "ada@" };

  it("goes back to a visitor, who sees the field", async () => {
    const { onInvalid, result } = composer({ kind: "visitor" });
    await act(() => result.current.post(half));
    expect(onInvalid).toHaveBeenCalledWith("email");
    expect(result.current.problem?.field).toBe("email");
    expect(sentTo(createPublicOrg)).toEqual([]);
  });

  it("does not stop somebody who signed in since", async () => {
    answer(create, toId("feedback", "idea_1"));
    const { onPosted, result } = composer(ADA);
    await act(() => result.current.post(half));
    expect(sentTo(create)).toHaveLength(1);
    expect(result.current.problem).toBeNull();
    expect(onPosted).toHaveBeenCalledOnce();
  });

  it("is left out before we know who writes", async () => {
    answer(createPublicOrg, toId("feedback", "idea_1"));
    const { onPosted, result } = composer({ kind: "unknown" });
    await act(() => result.current.post(half));
    expect(sentTo(createPublicOrg)).toEqual([
      expect.objectContaining({ email: undefined }),
    ]);
    expect(onPosted).toHaveBeenCalledOnce();
  });
});
