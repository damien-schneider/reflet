import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const route = vi.hoisted(() => ({ pathname: "" }));

vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));

import { SectionBar } from "@/features/dashboard/components/section-bar";

beforeEach(() => {
  route.pathname = "/dashboard/acme/project/portal";
});

describe("SectionBar", () => {
  it("names the page and opens the others of its section", async () => {
    render(<SectionBar isAdmin orgSlug="acme" />);
    await userEvent.click(
      screen.getByRole("button", { name: "Settings: Portal" })
    );
    expect(
      await screen.findByRole("menuitem", { name: "Portal" })
    ).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("menuitem", { name: "Members" })).toHaveAttribute(
      "href",
      "/dashboard/acme/project/members"
    );
    expect(
      screen.queryByRole("menuitem", { name: "Webhooks" })
    ).not.toBeInTheDocument();
  });

  it("leaves out what a member may not open", async () => {
    route.pathname = "/dashboard/acme/project/members";
    render(<SectionBar isAdmin={false} orgSlug="acme" />);
    await userEvent.click(screen.getByRole("button", { name: /^Settings:/ }));
    await screen.findByRole("menuitem", { name: "Members" });
    expect(
      screen.queryByRole("menuitem", { name: "Support email" })
    ).not.toBeInTheDocument();
  });

  it("names a page a member came to by a link, without a menu", () => {
    route.pathname = "/dashboard/acme/project/api-keys";
    render(<SectionBar isAdmin={false} orgSlug="acme" />);
    const bar = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(bar).toHaveTextContent(/Developers.*Keys/);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("keeps the actions of the page in the bar", () => {
    render(
      <SectionBar
        actions={<button type="button">Save changes</button>}
        isAdmin
        orgSlug="acme"
      />
    );
    expect(screen.getByRole("button", { name: "Save changes" })).toBeVisible();
  });
});
