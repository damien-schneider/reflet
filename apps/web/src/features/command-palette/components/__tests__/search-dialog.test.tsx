import { api } from "@reflet/backend/convex/_generated/api";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getDefaultStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SearchDialog } from "@/features/command-palette/components/search-dialog";
import { workspaceSections } from "@/features/dashboard/lib/navigation/sections";
import { toId } from "@/lib/convex-helpers";
import { commandPaletteOpenAtom } from "@/store/dashboard-atoms";
import { answerPart, refuse, resetConvex } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("convex/react", () => import("@/testing/fake-convex"));

const NOTHING = { hasMore: false, items: [] };
const FOUND = {
  conversations: NOTHING,
  people: {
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
  },
  releases: NOTHING,
  requests: {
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
  },
  surveys: NOTHING,
} as const;

const ORG: MemberOrganization = {
  _creationTime: 0,
  _id: toId("organizations", "org1"),
  isPublic: true,
  name: "Acme",
  role: "owner",
  slug: "acme",
  subscriptionTier: "free",
};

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
    resetConvex();
    getDefaultStore().set(commandPaletteOpenAtom, false);
    visit("/dashboard/acme");
    pretendLayout();
    answerPart(api.organizations.content_search.searchWorkspace, FOUND);
    answerPart(api.people.profile.get, {
      conversations: { count: 0, hasMore: false, latest: [] },
      requests: {
        count: 1,
        hasMore: false,
        latest: [{ id: "r2", stage: null, title: "Weekly report" }],
      },
      votes: { count: 0, hasMore: false, latest: [] },
    });
  });

  it("opens and closes with the same keys, from anywhere", async () => {
    const user = await openSearch();
    expect(screen.getByRole("dialog", { name: "Search" })).toBeVisible();
    expect(
      screen.getByRole("combobox", {
        name: "Search requests, people, pages and actions",
      })
    ).toHaveFocus();
    await user.keyboard("{Meta>}k{/Meta}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("goes to a page with the keyboard alone", async () => {
    const user = await openSearch();
    await user.keyboard("bill{Enter}");
    expect(currentAddress()).toBe("/dashboard/acme/project/billing");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("opens the request that was found", async () => {
    const user = await openSearch();
    await user.keyboard("dark");
    const row = await screen.findByRole("option", { name: /Dark mode/ });
    expect(row).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Enter}");
    expect(currentAddress()).toBe("/dashboard/acme/feedback/r1");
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
    expect(
      screen.getByRole("combobox", { name: "Search what Sofia Klein sent" })
    ).toBeVisible();
    await user.keyboard("{Backspace}");
    expect(screen.getByRole("combobox")).toHaveValue("sofia");
  });

  it("still finds pages, and says so, when the server cannot search", async () => {
    refuse(api.organizations.content_search.searchWorkspace);
    const user = await openSearch();
    await user.keyboard("bill");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn’t search your workspace. Change a letter to try again."
    );
    expect(screen.getByRole("option", { name: /Billing/ })).toBeVisible();
    await user.keyboard("xyz");
    await waitFor(() =>
      expect(screen.queryByRole("option", { name: /Billing/ })).toBeNull()
    );
    expect(screen.queryByText(/Nothing found/)).toBeNull();
  });

  it("says so when it cannot look up what a person sent", async () => {
    refuse(api.people.profile.get);
    const user = await openSearch();
    await user.keyboard("sofia");
    await user.click(
      await screen.findByRole("option", { name: /Sofia Klein/ })
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn’t look up what Sofia Klein sent. Go back and try again."
    );
  });
});
