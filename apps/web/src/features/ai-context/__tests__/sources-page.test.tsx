import { api } from "@reflet/backend/convex/_generated/api";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, expect, it, vi } from "vitest";
import { SourcesPage } from "@/features/ai-context/components/sources-page";
import type { AiSource } from "@/features/ai-context/lib/source-facts";
import {
  ORG_ID,
  renderInWorkspace,
} from "@/features/project/testing/render-in-workspace";
import { toId } from "@/lib/convex-helpers";
import {
  allSent,
  answer,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { create, list, refresh, remove } = api.integrations.website_references;
const SOURCE_ID = toId("websiteReferences", "docs");

const aSource = (edits: Partial<AiSource> = {}): AiSource => ({
  _id: SOURCE_ID,
  status: "success",
  title: "Docs",
  url: "https://acme.com/docs",
  ...edits,
});

const field = () => screen.getByRole("textbox", { name: "Add a page" });

const add = (url: string) => {
  fireEvent.change(field(), { target: { value: url } });
  fireEvent.click(screen.getByRole("button", { name: "Add page" }));
};

beforeEach(() => {
  resetConvex();
  visit("/dashboard/acme/project/ai-context");
  answer(list, []);
});

it("adds an address typed without its https, and clears the field", async () => {
  renderInWorkspace(<SourcesPage />);
  add("acme.com/docs");
  await waitFor(() => expect(field()).toHaveValue(""));
  expect(sentTo(create)).toEqual([
    { organizationId: ORG_ID, url: "https://acme.com/docs" },
  ]);
});

it("keeps what you typed when it is wrong or refused", async () => {
  renderInWorkspace(<SourcesPage />);
  add("acme");
  expect(screen.getByRole("alert")).toHaveTextContent("the address of a page");
  expect(allSent()).toEqual([]);

  refuse(create, new ConvexError("This page is already on the list"));
  add("acme.com/docs");
  expect(
    await screen.findByText("This page is already on the list")
  ).toBeVisible();
  expect(field()).toHaveValue("acme.com/docs");
});

it("reads a page again, and takes it away with a way back", async () => {
  answer(list, [aSource()]);
  renderInWorkspace(<SourcesPage />);
  fireEvent.click(screen.getByRole("button", { name: "Read Docs again" }));
  expect(sentTo(refresh)).toEqual([{ id: SOURCE_ID }]);

  fireEvent.click(screen.getByRole("button", { name: "Remove Docs" }));
  fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
  await waitFor(() =>
    expect(sentTo(create)).toEqual([
      { organizationId: ORG_ID, url: "https://acme.com/docs" },
    ])
  );
  expect(sentTo(remove)).toEqual([{ id: SOURCE_ID }]);
});

it("says what to do about a page it could not read", () => {
  answer(list, [aSource({ problem: "refused", status: "error" })]);
  renderInWorkspace(<SourcesPage />);
  expect(
    screen.getByText(/Add a page that opens without a login\./)
  ).toBeVisible();
});

it("shows a member the pages, with nothing to change", () => {
  answer(list, [aSource({ status: "error" })]);
  renderInWorkspace(<SourcesPage />, "member");
  expect(screen.getByRole("link", { name: /^Docs/ })).toBeVisible();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: /Docs|Add page/ })
  ).not.toBeInTheDocument();
});
