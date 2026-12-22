import { describe, expect, it } from "vitest";
import {
  draftTitle,
  searchText,
} from "@/features/inbox/lib/request/request-draft";

describe("a request from a conversation", () => {
  it("takes the subject as the title", () => {
    expect(
      draftTitle({ body: "Is there a dark theme?", subject: "Dark mode" })
    ).toBe("Dark mode");
  });

  it("takes the first sentence when there is no subject", () => {
    expect(
      draftTitle({
        body: "Is there a dark theme for the dashboard? We work nights.",
      })
    ).toBe("Is there a dark theme for the dashboard?");
    expect(draftTitle({ body: "Export one quarter.\nThanks" })).toBe(
      "Export one quarter"
    );
  });

  it("cuts a long sentence between two words", () => {
    const title = draftTitle({ body: "please add this ".repeat(20) });
    expect(title.length).toBeLessThanOrEqual(91);
    expect(title).toMatch(/ (?:please|add|this)…$/);
  });

  it("searches with the subject and the first lines", () => {
    expect(searchText({ body: "Can it follow my Mac?", subject: "Dark" })).toBe(
      "Dark Can it follow my Mac?"
    );
    expect(searchText({ body: "a".repeat(900) })).toHaveLength(200);
  });
});
