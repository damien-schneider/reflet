import { describe, expect, it } from "vitest";
import {
  inboxConversation,
  inboxMessage,
  inboxNote,
} from "@/features/inbox/lib/__tests__/inbox.fixtures";
import {
  lastReplyId,
  threadItems,
} from "@/features/inbox/lib/thread/thread-items";

const kinds = (items: { kind: string }[]) => items.map(({ kind }) => kind);

const FIRST = inboxMessage("m1", {
  createdAt: 100,
  pageUrl: "https://acme.com/pricing",
});
const SECOND = inboxMessage("m2", {
  createdAt: 300,
  pageUrl: "https://acme.com/pricing",
});

describe("threadItems", () => {
  it("puts notes between the messages they were written after", () => {
    const items = threadItems(
      inboxConversation("c", { guestEmail: "a@b.co" }),
      [FIRST, SECOND],
      [inboxNote("n", { createdAt: 200 })]
    );
    expect(kinds(items)).toEqual(["message", "note", "message"]);
  });

  it("names the page once, until they move to another", () => {
    const items = threadItems(
      inboxConversation("c", { guestEmail: "a@b.co" }),
      [
        FIRST,
        SECOND,
        inboxMessage("m3", { createdAt: 400, pageUrl: "https://acme.com/" }),
      ],
      []
    );
    expect(
      items.map((item) => (item.kind === "message" ? item.page : null))
    ).toEqual(["acme.com/pricing", null, "acme.com"]);
  });

  it("tells that the widget asked for an email, only when it is still missing", () => {
    const visitor = { lastSeenAt: 0 };
    const anonymous = inboxConversation("c", { visitor });
    expect(kinds(threadItems(anonymous, [FIRST, SECOND], []))).toEqual([
      "message",
      "email-asked",
      "message",
    ]);
    expect(
      kinds(threadItems({ ...anonymous, guestEmail: "a@b.co" }, [FIRST], []))
    ).toEqual(["message"]);
    expect(kinds(threadItems(inboxConversation("c"), [FIRST], []))).toEqual([
      "message",
    ]);
  });
});

it("finds the newest reply of the team", () => {
  const reply = (id: string) => inboxMessage(id, { senderType: "admin" });
  expect(lastReplyId([reply("r1"), FIRST, reply("r2"), SECOND])).toBe("r2");
  expect(lastReplyId([FIRST])).toBeUndefined();
});
