import { api } from "@reflet/backend/convex/_generated/api";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { RequestsPage } from "@/features/feedback/requests/requests-page";
import { answerWorkspace } from "@/features/feedback/testing/answer-workspace";
import { row } from "@/features/feedback/testing/requests";
import { answer, resetConvex } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const DARK = row("dark", { commentCount: 1, isApproved: false });
const EXPORT = row("export", {
  commentCount: 2,
  isInternal: true,
  title: "Export to Notion",
});

const SHOWN = row("shown", { commentCount: 5, title: "Single sign-on" });

beforeAll(pretendLayout);

beforeEach(() => {
  resetConvex();
  visit("/dashboard/acme");
  answer(api.feedback.list.listByOrganization, [DARK, EXPORT, SHOWN]);
  answer(api.feedback.requests.summary, {
    isPartial: false,
    open: 2,
    pairs: 0,
    people: 6,
    toReview: 0,
    waiting: 2,
  });
});

const openList = ({ isPublic = true } = {}) => {
  answerWorkspace({ isPublic, role: "owner" });
  render(
    <Provider store={createStore()}>
      <RequestsPage slug="acme" />
    </Provider>
  );
};

const openSelectionMenu = async () => {
  for (const { title } of [DARK, EXPORT, SHOWN]) {
    await userEvent.click(
      screen.getByRole("checkbox", { name: `Select ${title}` })
    );
  }
  await userEvent.click(
    screen.getByRole("button", { name: "More for the selection" })
  );
};

describe("showing requests to everyone from the list", () => {
  it("says how many replies go public with one", async () => {
    openList();
    fireEvent.contextMenu(screen.getByRole("link", { name: EXPORT.title }));
    expect(
      await screen.findByRole("menuitem", {
        name: "Show to everyone Its 2 replies go public too",
      })
    ).toBeVisible();
  });

  it("adds up those of the selection that are not public yet", async () => {
    openList();
    await openSelectionMenu();
    expect(
      await screen.findByRole("menuitem", {
        name: "Show to everyone Their 3 replies go public too",
      })
    ).toBeVisible();
  });

  it("counts none in a private workspace, where no reply is public", async () => {
    openList({ isPublic: false });
    const choice = { name: "Show to everyone" };
    fireEvent.contextMenu(screen.getByRole("link", { name: EXPORT.title }));
    expect(await screen.findByRole("menuitem", choice)).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await openSelectionMenu();
    expect(await screen.findByRole("menuitem", choice)).toBeVisible();
  });
});
