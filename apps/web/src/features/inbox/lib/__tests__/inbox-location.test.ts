import { describe, expect, it } from "vitest";
import {
  inboxQuery,
  readInboxLocation,
} from "@/features/inbox/lib/inbox-location";

const read = (query: string) => readInboxLocation(new URLSearchParams(query));

describe("readInboxLocation", () => {
  it("opens the conversation a link names, in any view", () => {
    expect(read("conversation=c1")).toEqual({
      conversationId: "c1",
      isProfileOpen: false,
      isWritingEmail: false,
      owner: "everyone",
      view: "active",
    });
    expect(read("view=closed&conversation=c1").view).toBe("closed");
  });

  it("falls back to the whole inbox for values it does not know", () => {
    expect(read("view=archived&person=1&conversation=")).toEqual(read(""));
  });
});

describe("inboxQuery", () => {
  it("leaves the defaults out of the address", () => {
    expect(inboxQuery({})).toBe("");
    expect(inboxQuery(read(""))).toBe("");
  });

  it("reads back what it wrote", () => {
    const query = "?view=closed&owner=mine&conversation=c1&person=open";
    expect(inboxQuery(read(query))).toBe(query);
  });

  it("does not keep a conversation open behind a new email", () => {
    expect(inboxQuery({ conversationId: "c1", isWritingEmail: true })).toBe(
      "?new=email"
    );
  });

  it("opens a profile only with the conversation it belongs to", () => {
    expect(inboxQuery({ conversationId: null, isProfileOpen: true })).toBe("");
  });
});
