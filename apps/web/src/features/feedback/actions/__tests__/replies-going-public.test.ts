import { describe, expect, it } from "vitest";
import {
  repliesGoingPublic,
  repliesOnApproval,
} from "@/features/feedback/actions/replies-going-public";

const PORTAL = { isPublic: true };
const PRIVATE = { isPublic: false };
const withReplies = (commentCount: number) => ({ commentCount });

describe("the replies that go public with a request", () => {
  it("counts them for one request and for many", () => {
    expect(repliesGoingPublic([withReplies(1)], PORTAL)).toBe(
      "Its 1 reply goes public too"
    );
    expect(repliesGoingPublic([withReplies(1), withReplies(2)], PORTAL)).toBe(
      "Their 3 replies go public too"
    );
    expect(repliesOnApproval(withReplies(2), PORTAL)).toBe(
      "Its 2 replies go public too once you approve it."
    );
  });

  it("says nothing when nobody replied", () => {
    expect(
      repliesGoingPublic([withReplies(0), withReplies(0)], PORTAL)
    ).toBeNull();
    expect(repliesOnApproval(withReplies(0), PORTAL)).toBeNull();
  });

  it("says nothing in a private workspace, where none does", () => {
    expect(repliesGoingPublic([withReplies(2)], PRIVATE)).toBeNull();
    expect(repliesOnApproval(withReplies(2), PRIVATE)).toBeNull();
  });
});
