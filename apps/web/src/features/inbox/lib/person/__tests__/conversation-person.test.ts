import { describe, expect, it } from "vitest";
import {
  contactLine,
  conversationName,
  pageLabel,
  shortName,
} from "@/features/inbox/lib/person/conversation-person";

const VISITOR = {
  browser: "Safari 18.1",
  language: "fr-FR",
  os: "macOS",
  pageUrl: "https://app.acme.com/billing/invoices?tab=2",
};

describe("somebody who gave a name", () => {
  const sofia = {
    user: { email: "sofia@northwind.com", name: "Sofia Klein" },
    visitor: VISITOR,
  };

  it("is called by it", () => {
    expect(conversationName(sofia)).toBe("Sofia Klein");
    expect(shortName(sofia)).toBe("Sofia");
    expect(contactLine(sofia)).toBe("sofia@northwind.com");
  });

  it("is called by the address when that is all they gave", () => {
    const guest = { guestEmail: "lina@brightdesk.io" };
    expect(conversationName(guest)).toBe("lina@brightdesk.io");
    expect(shortName(guest)).toBe("lina@brightdesk.io");
  });
});

describe("a visitor without an email", () => {
  it("is described by what we saw", () => {
    expect(conversationName({ visitor: VISITOR })).toBe("Visitor on /billing");
    expect(shortName({ visitor: VISITOR })).toBe("the visitor");
    expect(contactLine({ visitor: VISITOR })).toBe(
      "No email yet. Safari on macOS, French"
    );
  });

  it("never invents what we did not see", () => {
    expect(conversationName({})).toBe("Visitor");
    expect(conversationName({ visitor: { pageUrl: "not a url" } })).toBe(
      "Visitor"
    );
    expect(contactLine({})).toBe("No email yet.");
    expect(contactLine({ visitor: { language: "??" } })).toBe("No email yet.");
  });
});

describe("pageLabel", () => {
  it("leaves out the protocol, the query and a lone slash", () => {
    expect(pageLabel(VISITOR.pageUrl)).toBe("app.acme.com/billing/invoices");
    expect(pageLabel("https://acme.com/")).toBe("acme.com");
    expect(pageLabel(undefined)).toBeNull();
  });
});
