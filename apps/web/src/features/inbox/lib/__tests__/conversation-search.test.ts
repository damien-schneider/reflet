import { expect, it } from "vitest";
import { matchesConversationSearch } from "@/features/inbox/lib/conversation-search";

const CONVERSATION = {
  lastMessagePreview: "Can I export just one quarter?",
  subject: "Exports",
  user: { email: "lucas@example.com", name: "Lucas Moreau" },
};

it.each(["", "  ", "lucas", "EXPORT", "quarter lucas", "example.com"])(
  "finds the conversation with %j",
  (query) => {
    expect(matchesConversationSearch(CONVERSATION, query)).toBe(true);
  }
);

it("needs every word", () => {
  expect(matchesConversationSearch(CONVERSATION, "lucas invoice")).toBe(false);
});

it("finds a visitor by what the row calls them", () => {
  const visitor = { visitor: { pageUrl: "https://acme.com/pricing" } };
  expect(matchesConversationSearch(visitor, "visitor pricing")).toBe(true);
});
