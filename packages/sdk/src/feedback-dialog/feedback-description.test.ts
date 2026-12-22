import { describe, expect, it } from "vitest";
import { feedbackDescription } from "./feedback-description";

describe("feedbackDescription", () => {
  it("trims what the visitor wrote", () => {
    expect(feedbackDescription("  The export is empty. ", null)).toBe(
      "The export is empty."
    );
  });

  it("says so when there are no details", () => {
    expect(feedbackDescription("  ", null)).toBe(
      "No additional details provided."
    );
  });

  it("ends with the email an anonymous visitor left", () => {
    expect(feedbackDescription("Broken", "ada@example.com")).toBe(
      "Broken\n\n---\nContact: ada@example.com"
    );
  });

  it("leaves the contact out when the email field is empty", () => {
    expect(feedbackDescription("Broken", "")).toBe("Broken");
  });
});
