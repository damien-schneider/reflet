import { describe, expect, it } from "vitest";
import {
  groupConversations,
  isNamedByView,
  neighbourOf,
  nextWaiting,
  withOpenConversation,
} from "@/features/inbox/lib/inbox-groups";

const row = (
  _id: string,
  status: "awaiting_reply" | "closed" | "open" | "resolved",
  lastMessageAt = 0
) => ({ _id, lastMessageAt, status });

const GROUPS = groupConversations([
  row("ada", "awaiting_reply", 50),
  row("lucas", "open", 10),
  row("sofia", "open", 40),
  row("tomas", "resolved", 30),
]);

const ids = (groups: { rows: { _id: string }[] }[]) =>
  groups.map(({ rows }) => rows.map(({ _id }) => _id));

describe("groupConversations", () => {
  it("sorts people by who acts next, newest first, and drops empty groups", () => {
    expect(GROUPS.map(({ label }) => label)).toEqual([
      "Waiting for you",
      "Waiting on customers",
      "Closed",
    ]);
    expect(ids(GROUPS)).toEqual([["sofia", "lucas"], ["ada"], ["tomas"]]);
    expect(groupConversations([row("a", "open")])).toHaveLength(1);
  });

  it("orders closed conversations by when they were closed", () => {
    const groups = groupConversations([
      { ...row("old", "closed", 90), closedAt: 100 },
      { ...row("new", "resolved", 10), closedAt: 200 },
    ]);
    expect(ids(groups)).toEqual([["new", "old"]]);
  });
});

describe("isNamedByView", () => {
  it("drops the group head only where the title already says it", () => {
    const closed = groupConversations([row("tomas", "resolved")]);
    expect(isNamedByView(closed, "closed")).toBe(true);
    expect(isNamedByView(closed, "active")).toBe(false);
    expect(isNamedByView(GROUPS, "closed")).toBe(false);
  });
});

describe("withOpenConversation", () => {
  it("keeps the conversation being read, once", () => {
    const rows = [row("sofia", "open")];
    expect(withOpenConversation(rows, row("ada", "closed"))).toHaveLength(2);
    expect(withOpenConversation(rows, row("sofia", "open"))).toHaveLength(1);
    expect(withOpenConversation(rows, null)).toHaveLength(1);
  });
});

describe("neighbourOf", () => {
  it("walks the list as it is shown and stops at both ends", () => {
    expect(neighbourOf(GROUPS, "lucas", 1)?._id).toBe("ada");
    expect(neighbourOf(GROUPS, "sofia", -1)?._id).toBe("sofia");
    expect(neighbourOf(GROUPS, "tomas", 1)?._id).toBe("tomas");
    expect(neighbourOf(GROUPS, null, 1)?._id).toBe("sofia");
    expect(neighbourOf([], null, 1)).toBeUndefined();
  });
});

describe("nextWaiting", () => {
  it("opens the next person waiting, never somebody who is not", () => {
    expect(nextWaiting(GROUPS, "sofia")?._id).toBe("lucas");
    expect(nextWaiting(GROUPS, "lucas")?._id).toBe("sofia");
    expect(nextWaiting(GROUPS, "ada")?._id).toBe("sofia");
    expect(
      nextWaiting(groupConversations([row("a", "open")]), "a")
    ).toBeUndefined();
  });
});
