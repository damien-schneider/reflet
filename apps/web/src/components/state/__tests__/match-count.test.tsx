import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { MatchCount } from "@/components/state/match-count";

it("says how much of a list is left, and nothing about a whole one", () => {
  const { rerender } = render(<MatchCount count={null} noun="request" />);
  const status = screen.getByRole("status");
  expect(status).toBeEmptyDOMElement();
  for (const [count, words] of [
    [2, "2 requests match"],
    [1, "1 request matches"],
    [0, "No request matches"],
  ] as const) {
    rerender(<MatchCount count={count} noun="request" />);
    expect(status).toHaveTextContent(words);
  }
});
