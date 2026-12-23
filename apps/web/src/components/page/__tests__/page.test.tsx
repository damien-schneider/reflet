import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Page } from "@/components/page/page-frame";
import { SectionHead } from "@/components/page/section/section-head";

describe("Page", () => {
  it("has one main title with its summary and actions", () => {
    render(
      <Page
        actions={<button type="button">New request</button>}
        summary="24 open requests. 3 wait for a first answer."
        title="Feedback"
      >
        <SectionHead title="Planned" />
      </Page>
    );

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Feedback"
    );
    expect(
      screen.getByText("24 open requests. 3 wait for a first answer.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "New request" })
    ).toBeInTheDocument();
  });

  it("holds the place of a summary that is still loading", () => {
    const { container, rerender } = render(
      <Page summary={null} title="Feedback">
        List
      </Page>
    );
    const skeleton = () =>
      container.querySelector('[data-slot="summary-skeleton"]');

    expect(skeleton()).toBeInTheDocument();

    rerender(
      <Page summary="No requests yet." title="Feedback">
        List
      </Page>
    );

    expect(skeleton()).toBeNull();
    expect(screen.getByText("No requests yet.")).toBeInTheDocument();
  });

  it("leaves no empty line without a summary", () => {
    const { container } = render(<Page title="Billing">Plan</Page>);

    expect(
      container.querySelector('[data-slot="summary-skeleton"]')
    ).toBeNull();
    expect(container.querySelector("p")).toBeNull();
  });
});

describe("SectionHead", () => {
  it("takes the heading level of its place in the page", () => {
    render(
      <>
        <SectionHead count={3} id="planned" title="Planned" />
        <SectionHead as="h3" hint="Anyone can read these." title="Comments" />
      </>
    );

    expect(
      screen.getByRole("heading", { level: 2, name: "Planned" })
    ).toHaveAttribute("id", "planned");
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Comments" })
    ).toBeInTheDocument();
    expect(screen.getByText("Anyone can read these.")).toBeInTheDocument();
  });

  it("shows a count of zero", () => {
    render(<SectionHead count={0} title="Planned" />);

    expect(screen.getByText("0")).toBeInTheDocument();
  });
});
