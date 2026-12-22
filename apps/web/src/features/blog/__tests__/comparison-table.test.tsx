import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ComparisonTable } from "@/features/blog/components/comparison-table";

const answerOf = (feature: string) => {
  const row = screen.getByRole("row", { name: new RegExp(feature) });
  return within(row).getAllByRole("cell").at(-1);
};

describe("the table that sets Reflet next to another product", () => {
  it("says when the other product’s site is silent, rather than no", () => {
    render(
      <ComparisonTable
        competitor={{ jira: "no", selfHosting: "unstated", voting: "yes" }}
        competitorName="Acme"
      />
    );

    expect(answerOf("Self-hosting")).toHaveTextContent("Not on its site");
    expect(answerOf("Jira")).toHaveTextContent("No");
    expect(answerOf("Votes")).toHaveTextContent("Yes");
  });

  it("leaves out what the post says nothing about", () => {
    render(
      <ComparisonTable competitor={{ voting: "yes" }} competitorName="Acme" />
    );

    expect(screen.queryByText("Self-hosting")).not.toBeInTheDocument();
  });
});
