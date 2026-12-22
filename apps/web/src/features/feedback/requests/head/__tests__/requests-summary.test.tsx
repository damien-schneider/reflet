import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RequestsWaysIn } from "@/features/feedback/requests/head/requests-summary";
import type { Summary } from "@/features/feedback/requests/head/summary-text";
import { summaryText } from "@/features/feedback/requests/head/summary-text";

const summary = (change: Partial<Summary> = {}): Summary => ({
  isPartial: false,
  open: 37,
  pairs: 0,
  people: 139,
  toReview: 0,
  waiting: 3,
  ...change,
});

describe("the sentence under All requests", () => {
  it.each([
    [{}, "37 open requests from 139 people. 3 wait for a first answer."],
    [
      { open: 1, people: 1, waiting: 1 },
      "1 open request from 1 person. 1 waits for a first answer.",
    ],
    [
      { waiting: 0 },
      "37 open requests from 139 people. Everyone has a first answer.",
    ],
    [{ open: 0 }, "No open requests right now."],
    [
      { isPartial: true, waiting: 0 },
      "More than 37 open requests from 139 people. Everyone has a first answer.",
    ],
  ])("%o", (change, text) => {
    expect(summaryText(summary(change))).toBe(text);
  });
});

describe("what waits for a decision", () => {
  it("links to the review and to the pairs", () => {
    render(
      <RequestsWaysIn
        slug="acme"
        summary={summary({ pairs: 1, toReview: 100 })}
      />
    );
    expect(screen.getByRole("link", { name: "99+ to review" })).toHaveAttribute(
      "href",
      "/dashboard/acme/feedback/review"
    );
    expect(
      screen.getByRole("link", { name: "1 pair reads alike" })
    ).toHaveAttribute("href", "/dashboard/acme/feedback/duplicates");
  });

  it("is not there when nothing waits", () => {
    const { container } = render(
      <RequestsWaysIn slug="acme" summary={summary()} />
    );
    expect(container).toBeEmptyDOMElement();
  });
});
