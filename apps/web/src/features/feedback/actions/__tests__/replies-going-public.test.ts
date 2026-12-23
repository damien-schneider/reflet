import { describe, expect, it } from "vitest";
import {
  repliesGoingPublic,
  repliesOnApproval,
} from "@/features/feedback/actions/replies-going-public";

const withReplies = (commentCount: number) => ({ commentCount });

describe("the replies that go public with a request", () => {
  it("counts them for one request and for many", () => {
    expect(repliesGoingPublic([withReplies(1)])).toBe(
      "Its 1 reply goes public too"
    );
    expect(repliesGoingPublic([withReplies(1), withReplies(2)])).toBe(
      "Their 3 replies go public too"
    );
    expect(repliesOnApproval(withReplies(2))).toBe(
      "Its 2 replies go public too once you approve it."
    );
  });

  it("says nothing when nobody replied", () => {
    expect(repliesGoingPublic([withReplies(0), withReplies(0)])).toBeNull();
    expect(repliesOnApproval(withReplies(0))).toBeNull();
  });
});
