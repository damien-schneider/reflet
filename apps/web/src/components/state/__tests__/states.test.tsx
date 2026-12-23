import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "@/components/state/empty-state";
import { Notice } from "@/components/state/notice";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";

describe("Notice", () => {
  it("interrupts for an error and waits its turn for the rest", () => {
    render(
      <>
        <Notice action={<button type="button">Try again</button>} tone="error">
          Couldn’t save. Your changes are still here.
        </Notice>
        <Notice tone="limit">You have used 48 of 50 active requests.</Notice>
        <Notice>Votes from the widget show up here within a minute.</Notice>
      </>
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Couldn’t save. Your changes are still here."
    );
    expect(screen.getByRole("alert")).toContainElement(
      screen.getByRole("button", { name: "Try again" })
    );
    expect(screen.getAllByRole("status")).toHaveLength(2);
  });
});

describe("ReadOnlyNotice", () => {
  it("says who can change it and where to find them", () => {
    render(
      <ReadOnlyNotice
        membersHref="/acme/settings/members"
        toDo="change portal settings"
      />
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Read only. Ask an admin to change portal settings."
    );
    expect(screen.getByRole("link", { name: "View members" })).toHaveAttribute(
      "href",
      "/acme/settings/members"
    );
  });
});

describe("EmptyState", () => {
  it("keeps the root that other code finds it by", () => {
    const { container } = render(
      <EmptyState
        action={<button type="button">Add a request</button>}
        description="Requests from the portal land here."
        icon={<svg aria-hidden="true" />}
        title="No requests yet"
      />
    );

    expect(
      container.querySelectorAll(
        '[data-control-family="empty"][data-slot="root"]'
      )
    ).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 2, name: "No requests yet" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add a request" })
    ).toBeInTheDocument();
  });
});
