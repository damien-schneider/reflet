import { describe, expect, it } from "vitest";
import type { Reply } from "@/features/feedback/request/thread/replies";
import {
  answeredPerson,
  commenterName,
  foldComments,
  publicComments,
} from "@/features/portal/idea/comments/comment-list";

const reply = (
  _id: string,
  { author, ...rest }: Partial<Record<keyof Reply, unknown>> = {}
) =>
  ({
    _id,
    author: author ?? { name: "Maya Chen" },
    createdAt: 0,
    isInternal: false,
    ...rest,
  }) as unknown as Reply;

describe("comments on an idea", () => {
  it("never shows a note of the team, and starts with the latest word", () => {
    const comments = publicComments([
      reply("first", { createdAt: 1 }),
      reply("note", { createdAt: 2, isInternal: true }),
      reply("last", { createdAt: 3 }),
    ]);
    expect(comments.map(({ _id }) => _id)).toEqual(["last", "first"]);
  });

  it("does not hide a single comment behind a button", () => {
    const six = Array.from({ length: 6 }, (_, index) => reply(`${index}`));
    expect(foldComments(six, false).hidden).toBe(0);
    const seven = [...six, reply("6")];
    expect(foldComments(seven, false).hidden).toBe(2);
    expect(foldComments(seven, false).shown).toHaveLength(5);
    expect(foldComments(seven, true).shown).toHaveLength(7);
  });

  it("keeps an email address to itself", () => {
    const staff = reply("a", { author: { email: "maya@acme.example" } });
    expect(commenterName(staff)).not.toContain("@");
  });

  it("says who is answered, and nobody when that comment is gone", () => {
    const parent = reply("parent");
    const answer = reply("answer", { parentId: "parent" });
    expect(answeredPerson(answer, [parent, answer])).toBe("Maya");
    expect(answeredPerson(answer, [answer])).toBeNull();
    expect(answeredPerson(parent, [parent])).toBeNull();
    const takenBack = reply("parent", { deletedAt: 1 });
    expect(answeredPerson(answer, [takenBack, answer])).toBe(
      "a deleted comment"
    );
  });
});
