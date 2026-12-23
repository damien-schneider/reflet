import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it } from "vitest";
import { stubViewport } from "@/features/marketing/__tests__/browser-stubs";
import { CollectDemo } from "@/features/marketing/product/demos/collect/collect-demo";
import { FixDemo } from "@/features/marketing/product/demos/fix/fix-demo";
import { PlanDemo } from "@/features/marketing/product/demos/plan/plan-demo";
import { SortDemo } from "@/features/marketing/product/demos/sort/sort-demo";
import { StatusDemo } from "@/features/marketing/product/demos/status/status-demo";
import { TellDemo } from "@/features/marketing/product/demos/tell/tell-demo";

beforeAll(stubViewport);

describe("the collect example", () => {
  it("counts one vote in the list and in the form", async () => {
    render(<CollectDemo />);
    const [inList] = screen.getAllByRole("button", {
      name: "Vote for Dark mode for the dashboard, 47 votes",
    });
    if (!inList) {
      throw new Error("The list has no vote button");
    }
    await userEvent.click(inList);
    expect(
      screen.getAllByRole("button", {
        name: "Vote for Dark mode for the dashboard, 48 votes",
      })
    ).toHaveLength(2);
  });

  it("posts a new idea with your vote on it", async () => {
    render(<CollectDemo />);
    const title = screen.getByRole("textbox", { name: "Title" });
    await userEvent.clear(title);
    await userEvent.type(title, "Keyboard shortcuts{Enter}");
    expect(
      screen.getByRole("button", {
        name: "Vote for Keyboard shortcuts, 1 vote",
      })
    ).toHaveAttribute("aria-pressed", "true");
    expect(title).toHaveValue("");
  });
});

describe("the sort example", () => {
  it("moves the vote when you merge, and back when you undo", async () => {
    render(<SortDemo />);
    await userEvent.click(screen.getByRole("button", { name: "Merge them" }));
    expect(screen.getByText("3 votes")).toBeInTheDocument();
    const undo = screen.getByRole("button", { name: "Undo" });
    expect(undo).toHaveFocus();
    await userEvent.click(undo);
    expect(screen.getByText("2 votes")).toBeInTheDocument();
  });

  it("keeps the focus when you decide about a tag", async () => {
    render(<SortDemo />);
    await userEvent.click(
      screen.getByRole("button", { name: "Refuse the tag Billing" })
    );
    expect(
      screen.getByRole("button", {
        name: "Refused. Decide about Billing again.",
      })
    ).toHaveFocus();
  });
});

describe("the plan example", () => {
  it("shows the stages a new workspace starts with", () => {
    render(<PlanDemo />);
    expect(screen.getByText("Backlog")).toBeInTheDocument();
    expect(screen.getByText("1 of 4")).toBeInTheDocument();
  });

  it("puts the request on the public roadmap when it is planned", async () => {
    render(<PlanDemo />);
    expect(screen.getAllByText("Dark mode for the dashboard")).toHaveLength(1);
    await userEvent.click(
      screen.getByRole("button", { name: "Move to Planned" })
    );
    expect(screen.getAllByText("Dark mode for the dashboard")).toHaveLength(2);
    expect(screen.getByRole("status")).toHaveTextContent("Moved to Planned");
  });
});

describe("the fix example", () => {
  it("stands finished until it plays", () => {
    render(<FixDemo />);
    expect(screen.getByText("Shipped")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Run again" })
    ).toBeInTheDocument();
  });
});

describe("the tell example", () => {
  it("emails nobody who asked once their request is unlinked", async () => {
    render(<TellDemo />);
    expect(
      screen.getByText("Sofia, Lucas and the people who voted or follow.")
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("checkbox", { name: /Export the roadmap to CSV/ })
    );
    expect(
      screen.getByText("Sofia and the people who voted or follow.")
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Publish 4.2" }));
    expect(
      screen.getByText("Published. The requests it answers are shipped.")
    ).toBeInTheDocument();
  });
});

describe("the status example", () => {
  it("explains the day you move to", () => {
    render(<StatusDemo />);
    const day = screen.getByRole("slider", { name: "Day" });
    expect(day).toHaveAttribute(
      "aria-valuetext",
      expect.stringContaining("Dec 4. Public API was slow for 9 minutes.")
    );
    expect(screen.getByText("Slow for 9 min")).toBeInTheDocument();
    fireEvent.change(day, { target: { value: "0" } });
    expect(screen.getByText("Nothing went wrong")).toBeInTheDocument();
    expect(screen.queryByText("Slow for 9 min")).not.toBeInTheDocument();
  });
});
