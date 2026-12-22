import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getFunctionName } from "convex/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SearchDialog } from "@/features/command-palette/components/search-dialog";
import { workspaceSections } from "@/features/dashboard/lib/navigation/sections";

const { push, NOTHING } = vi.hoisted(() => ({
  NOTHING: { hasMore: false, items: [] },
  push: vi.fn<(href: string) => void>(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

vi.mock("convex/react", () => {
  const people = {
    hasMore: false,
    items: [
      {
        company: null,
        email: "sofia@northwind.example",
        id: "p1",
        image: null,
        name: "Sofia Klein",
      },
    ],
  };
  const requests = {
    hasMore: false,
    items: [
      {
        id: "r1",
        snippet: "We work nights.",
        stage: { color: "gray", name: "Planned" },
        status: "planned",
        title: "Dark mode",
      },
    ],
  };
  const list = { count: 1, hasMore: false };
  const answers: Record<string, unknown> = {
    "organizations/content_search:searchWorkspace": {
      conversations: NOTHING,
      people,
      releases: NOTHING,
      requests,
      surveys: NOTHING,
    },
    "people/profile:get": {
      conversations: { ...list, count: 0, latest: [] },
      requests: {
        ...list,
        latest: [{ id: "r2", stage: null, title: "Weekly report" }],
      },
      votes: { ...list, count: 0, latest: [] },
    },
  };
  return {
    useQuery: (query: Parameters<typeof getFunctionName>[0], args: unknown) =>
      args === "skip" ? undefined : answers[getFunctionName(query)],
  };
});

class NoResizes implements ResizeObserver {
  disconnect = vi.fn<() => void>();
  observe = vi.fn<() => void>();
  unobserve = vi.fn<() => void>();
}

const ORG = {
  _id: "org1",
  isPublic: true,
  name: "Acme",
  role: "owner",
  slug: "acme",
} as unknown as React.ComponentProps<typeof SearchDialog>["org"];

const openSearch = async () => {
  const user = userEvent.setup();
  render(
    <SearchDialog
      org={ORG}
      sections={workspaceSections({ isAdmin: true, slug: "acme" })}
    />
  );
  await user.keyboard("{Control>}k{/Control}");
  return user;
};

describe("the search dialog", () => {
  beforeEach(() => {
    push.mockReset();
    vi.stubGlobal("ResizeObserver", NoResizes);
    HTMLElement.prototype.scrollIntoView = vi.fn<() => void>();
  });

  it("opens and closes with the same keys, from anywhere", async () => {
    const user = await openSearch();
    expect(screen.getByRole("dialog", { name: "Search" })).toBeVisible();
    expect(screen.getByRole("combobox")).toHaveFocus();
    await user.keyboard("{Meta>}k{/Meta}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("goes to a page with the keyboard alone", async () => {
    const user = await openSearch();
    await user.keyboard("bill{Enter}");
    expect(push).toHaveBeenCalledWith("/dashboard/acme/project/billing");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("opens the request that was found", async () => {
    const user = await openSearch();
    await user.keyboard("dark");
    const row = await screen.findByRole("option", { name: /Dark mode/ });
    expect(row).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Enter}");
    expect(push).toHaveBeenCalledWith("/dashboard/acme/feedback/r1");
  });

  it("shows what a person sent, and goes back with Backspace", async () => {
    const user = await openSearch();
    await user.keyboard("sofia");
    await user.click(
      await screen.findByRole("option", { name: /Sofia Klein/ })
    );
    expect(
      await screen.findByRole("option", { name: /Weekly report/ })
    ).toBeVisible();
    await user.keyboard("{Backspace}");
    expect(screen.getByRole("combobox")).toHaveValue("sofia");
  });
});
