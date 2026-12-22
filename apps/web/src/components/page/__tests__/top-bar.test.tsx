import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TopBar } from "@/components/page/top-bar";

describe("TopBar", () => {
  it("names the way back and marks where you are", () => {
    render(
      <TopBar
        actions={<button type="button">Copy link</button>}
        back={{ href: "/acme/feedback", label: "Feedback" }}
        crumbs={[
          { href: "/acme/feedback", label: "Feedback" },
          { label: "Dark mode for the dashboard" },
        ]}
      />
    );

    expect(
      screen.getByRole("link", { name: "Back to Feedback" })
    ).toHaveAttribute("href", "/acme/feedback");

    const trail = within(screen.getByRole("navigation"));
    expect(trail.getByRole("link", { name: "Feedback" })).toHaveAttribute(
      "href",
      "/acme/feedback"
    );
    const current = trail.getByText("Dark mode for the dashboard");
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current).toHaveAttribute("title", "Dark mode for the dashboard");
    expect(
      screen.getByRole("button", { name: "Copy link" })
    ).toBeInTheDocument();
  });

  it("lets a menu stand in for the last crumb", () => {
    render(
      <TopBar
        crumbs={[
          { label: "Developers" },
          { label: "Keys", menu: <button type="button">Keys menu</button> },
        ]}
      />
    );

    expect(screen.queryByRole("link", { name: /Back to/ })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Keys menu" })
    ).toBeInTheDocument();
  });
});
