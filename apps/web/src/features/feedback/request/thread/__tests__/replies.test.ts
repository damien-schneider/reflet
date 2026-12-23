import { describe, expect, it } from "vitest";
import {
  answeredName,
  countAnswers,
  foldReplies,
  isEdited,
  replyAffiliation,
  replyAuthor,
  replyTone,
} from "@/features/feedback/request/thread/replies";
import { reply } from "@/features/feedback/testing/replies";
import { NOW } from "@/features/feedback/testing/requests";
import { toId } from "@/lib/convex-helpers";
import { personName } from "@/lib/person";

const parentId = (id: string) => toId("comments", id);

describe("who wrote a reply", () => {
  it("is a person with a company, the team, or an agent", () => {
    expect(replyAffiliation(reply("a"), "Acme")).toBe("Halcyon");
    expect(replyAffiliation(reply("a", { isTeam: true }), "Acme")).toBe(
      "Acme team"
    );
    const agent = reply("a", { author: undefined, kind: "cli" });
    expect(personName(replyAuthor(agent))).toBe("API");
    expect(replyAffiliation(agent, "Acme")).toBe("Agent");
  });

  it("decides how it looks: customer, team or note", () => {
    expect(replyTone(reply("a"))).toBe("customer");
    expect(replyTone(reply("a", { isTeam: true }))).toBe("team");
    expect(replyTone(reply("a", { isInternal: true, isTeam: true }))).toBe(
      "note"
    );
  });

  it("was edited only when it changed after it was written", () => {
    expect(isEdited(reply("a"))).toBe(false);
    expect(isEdited(reply("a", { updatedAt: NOW + 1 }))).toBe(true);
  });
});

describe("an answer to another reply", () => {
  const replies = [
    reply("a"),
    reply("b", { parentId: parentId("a") }),
    reply("c", { parentId: parentId("b") }),
    reply("d"),
  ];

  it("names who it answers", () => {
    expect(answeredName(reply("z", { parentId: parentId("a") }), replies)).toBe(
      "Ada"
    );
    expect(answeredName(reply("z"), replies)).toBeNull();
    expect(
      answeredName(reply("z", { parentId: parentId("gone") }), replies)
    ).toBeNull();
    const takenBack = reply("a", { author: undefined, deletedAt: NOW });
    expect(
      answeredName(reply("z", { parentId: parentId("a") }), [takenBack])
    ).toBe("a deleted reply");
  });

  it("goes away with the reply it answers, at any depth", () => {
    expect(countAnswers(parentId("a"), replies)).toBe(2);
    expect(countAnswers(parentId("d"), replies)).toBe(0);
  });
});

describe("a long conversation", () => {
  const many = (count: number) =>
    Array.from({ length: count }, (_, index) => reply(`r${index}`));

  it("shows the first ones and says how many it hides", () => {
    expect(foldReplies(many(9), false)).toMatchObject({ hidden: 6 });
    expect(foldReplies(many(9), false).shown).toHaveLength(3);
    expect(foldReplies(many(9), true)).toMatchObject({ hidden: 0 });
  });

  it("never hides a single reply", () => {
    expect(foldReplies(many(4), false)).toMatchObject({ hidden: 0 });
  });
});
