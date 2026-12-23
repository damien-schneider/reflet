import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { repliesText } from "@/components/request/replies-text";
import { ReplyCount } from "@/components/request/reply-count";

describe("what was said about a request", () => {
  it("counts the replies and names the notes apart", () => {
    expect(repliesText({ commentCount: 3, noteCount: 1 })).toBe(
      "3 replies, 1 team note"
    );
    expect(repliesText({ commentCount: 1, noteCount: 0 })).toBe("1 reply");
    expect(repliesText({ commentCount: 0, noteCount: 2 })).toBe("2 team notes");
  });

  it("says nothing about notes to people who can’t see them", () => {
    expect(repliesText({ commentCount: 0, noteCount: null })).toBe("0 replies");
  });

  it("is a number on screen and a sentence to hear", () => {
    const { container } = render(
      <ReplyCount counts={{ commentCount: 1234, noteCount: 1 }} />
    );
    expect(container).toHaveTextContent("1,2341,234 replies, 1 team note");
  });
});
