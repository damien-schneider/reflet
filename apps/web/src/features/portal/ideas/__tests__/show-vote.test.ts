import { describe, expect, it } from "vitest";
import { afterVote } from "@/features/portal/ideas/vote/show-vote";

describe("afterVote", () => {
  it("adds a vote, and takes it back with the same tap", () => {
    const voted = afterVote({ voteCount: 4, voteType: null }, "upvote");
    expect(voted).toEqual({ voteCount: 5, voteType: "upvote" });
    expect(afterVote(voted, "upvote")).toEqual({
      voteCount: 4,
      voteType: null,
    });
  });

  it("moves the count by two when the vote turns around", () => {
    expect(afterVote({ voteCount: 5, voteType: "upvote" }, "downvote")).toEqual(
      { voteCount: 3, voteType: "downvote" }
    );
  });
});
