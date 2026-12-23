import { describe, expect, it } from "vitest";
import {
  conversationTitle,
  customerStatus,
  replyPlace,
  replyRecipient,
  replyTimeWords,
  topicOf,
} from "@/features/support/lib/customer-words";

const HOUR = 3_600_000;

describe("topicOf", () => {
  it("is the first question or sentence of a message", () => {
    expect(topicOf("Can I export this? I need it by Monday.")).toBe(
      "Can I export this?"
    );
    expect(topicOf("\n\nMy export is empty.\nSince today.")).toBe(
      "My export is empty"
    );
  });

  it("does not stop inside a version or an address", () => {
    expect(topicOf("Version 2.4 of app.acme.example is slow. Why?")).toBe(
      "Version 2.4 of app.acme.example is slow"
    );
  });

  it("cuts a sentence that goes on", () => {
    const topic = topicOf("word ".repeat(40));
    expect(topic.length).toBeLessThanOrEqual(70);
    expect(topic.endsWith("…")).toBe(true);
  });
});

describe("a conversation in the customer’s words", () => {
  it("has a title, whatever is known about it", () => {
    expect(conversationTitle({ subject: "Invoice" })).toBe("Invoice");
    expect(conversationTitle({}, "Where is it? I looked.")).toBe(
      "Where is it?"
    );
    expect(conversationTitle({ lastMessagePreview: "Sent." })).toBe("Sent.");
    expect(conversationTitle({ subject: " " })).toBe("Your message");
  });

  it("says whose turn it is", () => {
    expect(customerStatus("open", "Acme")).toBe("Waiting for Acme");
    expect(customerStatus("awaiting_reply", "Acme")).toBe("Answered");
  });

  it("promises an email only when one goes out", () => {
    const address = "ada@example.com";
    expect(replyPlace({ address, state: "on" })).toContain("We email ada@");
    expect(replyPlace({ address, state: "confirm" })).toContain("confirm");
    expect(replyPlace({ address, state: "off" })).toBe("Replies appear here.");
    expect(replyPlace(undefined)).toBe("Replies appear here.");
  });

  it("writes back to whoever answered last", () => {
    const maya = {
      sender: { name: "Maya Chen" },
      senderType: "admin",
    } as const;
    const guest = { senderType: "user" } as const;
    expect(replyRecipient([guest, maya, guest], "Acme support")).toBe("Maya");
    expect(replyRecipient([guest], "Acme support")).toBe("Acme support");
  });

  it("rounds a reply time up, so nobody is let down", () => {
    expect(replyTimeWords(5 * 60_000)).toBe("Usually replies within an hour");
    expect(replyTimeWords(1.2 * HOUR)).toBe("Usually replies within 2 hours");
    expect(replyTimeWords(30 * HOUR)).toBe("Usually replies within 2 days");
  });
});
