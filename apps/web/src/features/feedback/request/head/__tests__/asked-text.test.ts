import { describe, expect, it } from "vitest";
import {
  askedText,
  momentInSentence,
} from "@/features/feedback/request/head/asked-text";
import { teammate, visitor } from "@/features/feedback/testing/people";
import { DAY, detail, NOW } from "@/features/feedback/testing/requests";

const asked = (change: Parameters<typeof detail>[0]) =>
  askedText(detail(change), NOW);

describe("who asked, when and where", () => {
  it("names the person and the place", () => {
    expect(asked({ createdAt: NOW - 30 * DAY })).toBe(
      "First asked Sep 6 by Ada Okafor, on your portal."
    );
  });

  it("does not repeat that a teammate asked it from the team", () => {
    expect(
      asked({
        askedFrom: "team",
        author: teammate(),
        createdAt: NOW - 30 * DAY,
      })
    ).toBe("First asked Sep 6 by Maya Chen.");
  });

  it("says who wrote it down for somebody else", () => {
    expect(
      asked({
        addedBy: { id: "user-me", image: null, name: "Maya Chen" },
        createdAt: NOW - 30 * DAY,
      })
    ).toBe("Added Sep 6 by Maya Chen for Ada Okafor.");
  });

  it("names the page a widget report came from", () => {
    expect(
      asked({
        askedFrom: "widget",
        author: visitor(),
        context: { url: "https://app.acme.example/exports?id=1" },
        createdAt: NOW - 30 * DAY,
      })
    ).toMatch(/^Sent from the widget Sep 6.*, on .*exports.*\.$/);
  });
});

describe("a moment in a sentence", () => {
  it("starts small", () => {
    expect(momentInSentence(NOW, NOW)).toMatch(/^today/);
    expect(momentInSentence(NOW - DAY, NOW)).toMatch(/^yesterday/);
    expect(momentInSentence(NOW - 30 * DAY, NOW)).toMatch(/^Sep 6/);
  });
});
