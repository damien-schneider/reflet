import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ArrowLink } from "@/components/list/arrow-link";
import { GroupHead } from "@/components/list/group-head";
import { ListSkeleton } from "@/components/list/list-skeleton";

describe("GroupHead", () => {
  it("is a plain heading with its count", () => {
    render(<GroupHead count={3} label="Waiting for a first answer" />);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Waiting for a first answer",
      })
    ).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("becomes the button that shows and hides its rows", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(
      <GroupHead
        collapse={{ contentId: "rows", isOpen: false, onToggle }}
        count={12}
        label="Planned"
      />
    );

    const button = screen.getByRole("button", { name: /Planned/ });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveAttribute("aria-controls", "rows");
    await user.click(button);

    expect(onToggle).toHaveBeenCalledOnce();
  });
});

describe("ListSkeleton", () => {
  it("says what is loading and draws the asked number of rows", () => {
    render(<ListSkeleton label="Loading requests" rows={3} shape="request" />);

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Loading requests");
    // The label, then one element per row.
    expect(status.children).toHaveLength(4);
  });
});

describe("ArrowLink", () => {
  it("links to more of the same", () => {
    render(<ArrowLink href="/acme/feedback/closed">18 closed</ArrowLink>);

    expect(screen.getByRole("link", { name: "18 closed" })).toHaveAttribute(
      "href",
      "/acme/feedback/closed"
    );
  });
});
