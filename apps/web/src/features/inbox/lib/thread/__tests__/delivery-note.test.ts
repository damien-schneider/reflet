import { describe, expect, it } from "vitest";
import {
  deliveryNote,
  deliveryProblem,
  replyReceipt,
} from "@/features/inbox/lib/thread/delivery-note";

const NOW = Date.UTC(2026, 11, 22);
const MINUTE = 60 * 1000;

describe("deliveryNote", () => {
  it("names the sender when the whole reply goes by email", () => {
    expect(
      deliveryNote({
        channel: { from: "support@acme.com", kind: "full" },
        name: "Sofia",
        now: NOW,
      })
    ).toEqual({
      channel: "email",
      text: "Emailed to Sofia from support@acme.com",
    });
  });

  it("promises a link by email only when one will go out", () => {
    const channel = { kind: "notice" } as const;
    expect(deliveryNote({ channel, name: "Sofia", now: NOW })?.text).toBe(
      "Sofia gets an email with a link to this chat"
    );
    expect(
      deliveryNote({
        channel,
        lastNoticeAt: NOW - 5 * MINUTE,
        name: "Sofia",
        now: NOW,
      })?.text
    ).toBe("Seen in the chat. An email with the link just went out.");
  });

  it.each(["no_email", "paused", "suppressed", "unverified_contact"] as const)(
    "says that %s means the chat only",
    (reason) => {
      const note = deliveryNote({
        channel: { kind: "none", reason },
        name: "Sofia",
        now: NOW,
      });
      expect(note?.channel).toBe("chat");
      expect(note?.text).toMatch(/Seen only/);
    }
  );

  it("says nothing while it does not know", () => {
    expect(
      deliveryNote({ channel: undefined, name: "Sofia", now: NOW })
    ).toBeUndefined();
  });
});

describe("deliveryProblem", () => {
  it("is a problem only when somebody has to act", () => {
    expect(
      deliveryProblem({
        deliveryStatus: "bounced",
        direction: "outbound",
        mode: "full",
      })
    ).toBe("bounced");
    expect(deliveryProblem({ direction: "skipped", reason: "no_email" })).toBe(
      null
    );
    expect(deliveryProblem(undefined)).toBeNull();
  });
});

describe("replyReceipt", () => {
  const email = {
    deliveryStatus: "bounced",
    direction: "outbound",
    mode: "full",
  } as const;

  it("prefers what the customer did over what the mail server said", () => {
    expect(replyReceipt({ email, isRead: true }, "Sofia").detail).toBe("Seen");
  });

  it("says what to do about a bounce", () => {
    expect(replyReceipt({ email, isRead: false }, "Sofia")).toEqual({
      detail: "This email bounced. Check the address.",
      state: "failed",
    });
  });

  it("tells delivered from sent, and names the reason for no email", () => {
    const receipt = (deliveryStatus: "delivered" | "sent") =>
      replyReceipt(
        { email: { ...email, deliveryStatus }, isRead: false },
        "Sofia"
      ).detail;
    expect(receipt("delivered")).toBe("Delivered to Sofia by email");
    expect(receipt("sent")).toBe("Emailed to Sofia");
    expect(
      replyReceipt(
        {
          email: { direction: "skipped", reason: "paused" },
          isRead: false,
        },
        "Sofia"
      ).detail
    ).toBe("Sent to the chat. Not emailed: sending is paused.");
  });
});
