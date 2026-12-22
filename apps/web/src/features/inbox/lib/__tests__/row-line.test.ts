import { expect, it } from "vitest";
import { inboxRow } from "@/features/inbox/lib/__tests__/inbox.fixtures";
import { rowLine } from "@/features/inbox/lib/row-line";

const reply = {
  isRead: false,
  isViewer: true,
  senderName: "Maya Chen",
  senderType: "admin",
} as const;

const BOUNCED = {
  deliveryStatus: "bounced",
  direction: "outbound",
  mode: "full",
} as const;

it("says who spoke last when it was one of us", () => {
  const row = inboxRow("c", { lastMessage: reply, lastMessagePreview: "Done" });
  expect(rowLine(row, "")).toEqual({
    prefix: "You",
    text: "Done",
    tone: "muted",
  });
  expect(
    rowLine({ ...row, lastMessage: { ...reply, isViewer: false } }, "").prefix
  ).toBe("Maya");
});

it("reads a customer's words out plainly, stronger while unread", () => {
  const row = inboxRow("c", { adminUnreadCount: 2, lastMessagePreview: "Hi" });
  expect(rowLine(row, "")).toEqual({ text: "Hi", tone: "prose" });
});

it("puts a bounce before everything else, unless they saw the reply", () => {
  const row = inboxRow("c", {
    lastMessage: { ...reply, delivery: BOUNCED },
    lastMessagePreview: "Done",
  });
  expect(rowLine(row, "my draft")).toEqual({
    text: "Your reply bounced. Check the address.",
    tone: "danger",
  });
  expect(
    rowLine(
      { ...row, lastMessage: { ...reply, delivery: BOUNCED, isRead: true } },
      ""
    ).tone
  ).toBe("muted");
});

it("reminds you of a draft you left", () => {
  expect(
    rowLine(inboxRow("c", { lastMessagePreview: "Hi" }), " Hello ")
  ).toEqual({ prefix: "Draft", text: "Hello", tone: "muted" });
});

it("still says something when the message was only a file", () => {
  expect(rowLine(inboxRow("c"), "").text).toBe("Sent a file");
});
