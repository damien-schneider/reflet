import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { getDefaultStore } from "jotai";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GeneralPage } from "@/features/project/components/general/general-page";
import {
  ORG_ID,
  renderInWorkspace,
} from "@/features/project/testing/render-in-workspace";
import { aWorkspace } from "@/features/project/testing/workspace-fixture";
import { generalDraftsAtom } from "@/store/settings-drafts";
import {
  answer,
  answerLater,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { currentAddress, router, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { update } = api.organizations.mutations;

beforeEach(() => {
  getDefaultStore().set(generalDraftsAtom, {});
  resetConvex();
  visit("/dashboard/acme/project/general");
  answer(api.organizations.queries.getBySlug, aWorkspace());
  answer(api.feedback.stale.getSettings, { settings: undefined });
  answer(api.organizations.statuses.list, []);
});

afterEach(() => {
  act(() => toast.dismiss());
});

const nameField = () => screen.getByRole("textbox", { name: "Name" });
const saveButton = () => screen.getByRole("button", { name: "Save changes" });

const type = (field: HTMLElement, value: string) =>
  fireEvent.change(field, { target: { value } });

it("saves only what changed, and says so", async () => {
  renderInWorkspace(<GeneralPage />);
  expect(saveButton()).toHaveAttribute("aria-disabled", "true");

  type(nameField(), " Acme Labs ");
  fireEvent.click(saveButton());

  expect(await screen.findByText("Saved")).toBeVisible();
  expect(sentTo(update)).toEqual([
    expect.objectContaining({
      id: ORG_ID,
      isPublic: undefined,
      name: "Acme Labs",
      slug: undefined,
    }),
  ]);
  expect(sentTo(api.feedback.stale.updateSettings)).toEqual([]);
});

it("keeps what is typed while a save is on its way", async () => {
  const finish = answerLater(update);
  renderInWorkspace(<GeneralPage />);

  type(nameField(), "Acme Labs");
  fireEvent.click(saveButton());
  type(nameField(), "Acme Labs Inc");
  await finish(ORG_ID);

  expect(nameField()).toHaveValue("Acme Labs Inc");
  expect(saveButton()).not.toHaveAttribute("aria-disabled", "true");
  expect(screen.queryByText("Saved")).not.toBeInTheDocument();
});

it("keeps a switch that is put back while a save is on its way", async () => {
  answer(api.organizations.queries.getBySlug, aWorkspace({ isPublic: false }));
  const finish = answerLater(update);
  renderInWorkspace(<GeneralPage />);
  const portal = screen.getByRole("switch", { name: "Public portal" });

  fireEvent.click(portal);
  fireEvent.click(saveButton());
  fireEvent.click(portal);
  answer(api.organizations.queries.getBySlug, aWorkspace({ isPublic: true }));
  await finish(ORG_ID);

  expect(portal).not.toBeChecked();
  expect(saveButton()).not.toHaveAttribute("aria-disabled", "true");
});

it("keeps the edits when the server refuses, and says why in plain words", async () => {
  refuse(update, new ConvexError("This slug is already taken"));
  renderInWorkspace(<GeneralPage />);

  type(screen.getByRole("textbox", { name: "Address" }), "apex");
  fireEvent.click(saveButton());

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Another workspace already uses this address."
  );
  expect(screen.getByRole("textbox", { name: "Address" })).toHaveValue("apex");
  expect(router.replace).not.toHaveBeenCalled();
});

it("sends a new address, with Ctrl and S too", async () => {
  renderInWorkspace(<GeneralPage />);
  type(screen.getByRole("textbox", { name: "Address" }), "Apex Labs");
  fireEvent.keyDown(window, { ctrlKey: true, key: "s" });

  await waitFor(() =>
    expect(sentTo(update)).toEqual([
      expect.objectContaining({ slug: "apex-labs" }),
    ])
  );
});

/** Saves another name and goes to the roadmap before the answer. */
const saveAndLeave = () => {
  renderInWorkspace(<GeneralPage />);
  type(nameField(), "Acme Labs");
  fireEvent.click(saveButton());
  visit("/dashboard/acme/roadmap");
  expect(screen.queryByText(/aren’t live yet/)).not.toBeInTheDocument();
};

it("tells somebody who left that the save worked", async () => {
  const finish = answerLater(update);
  saveAndLeave();
  await finish(ORG_ID);
  expect(await screen.findByText("Your changes are live")).toBeVisible();
});

it("tells somebody who left what is not live yet after a save", async () => {
  const portal = () => screen.getByRole("switch", { name: "Public portal" });
  const finish = answerLater(update);
  renderInWorkspace(<GeneralPage />);
  fireEvent.click(portal());
  fireEvent.click(saveButton());
  fireEvent.click(portal());
  visit("/dashboard/acme/roadmap");
  expect(screen.queryByText(/aren’t live yet/)).not.toBeInTheDocument();
  await finish(ORG_ID);
  expect(await screen.findByText("Your changes aren’t live yet")).toBeVisible();
  expect(screen.getByText(/^The first ones are saved\./)).toBeVisible();
});

it("says it once to somebody who typed on during a save and left", async () => {
  const finish = answerLater(update);
  renderInWorkspace(<GeneralPage />);
  type(nameField(), "Acme Labs");
  fireEvent.click(saveButton());
  type(nameField(), "Acme Labs Inc");
  visit("/dashboard/acme/roadmap");
  expect(screen.queryByText(/aren’t live yet/)).not.toBeInTheDocument();
  await finish(ORG_ID);
  expect(await screen.findByText("Your changes aren’t live yet")).toBeVisible();
});

it("tells somebody who left that the save failed, with the way back", async () => {
  let fail = () => {
    // Replaced by the request below.
  };
  answer(
    update,
    () =>
      new Promise((_resolve, reject) => {
        fail = () => reject(new Error("offline"));
      })
  );
  saveAndLeave();
  fail();
  expect(await screen.findByText("Your changes aren’t live yet")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Go back" }));
  expect(currentAddress()).toBe("/dashboard/acme/project/general");
});

it("offers the way back to edits that were never saved", async () => {
  renderInWorkspace(<GeneralPage />);
  type(nameField(), "Acme Labs");
  visit("/dashboard/acme/roadmap");
  expect(await screen.findByText("Your changes aren’t live yet")).toBeVisible();
});

it("follows a teammate in a field that was changed and changed back", async () => {
  renderInWorkspace(<GeneralPage />);
  type(nameField(), "Acme Labs");
  type(nameField(), "Acme");
  answer(
    api.organizations.queries.getBySlug,
    aWorkspace({ name: "Acme Studio" })
  );
  expect(nameField()).toHaveValue("Acme Studio");
  expect(saveButton()).toHaveAttribute("aria-disabled", "true");
});

it("does not save a workspace without a name", () => {
  renderInWorkspace(<GeneralPage />);
  type(nameField(), "");
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Give the workspace a name."
  );
  expect(saveButton()).toHaveAttribute("aria-disabled", "true");
});

it("puts everything back with Discard", () => {
  renderInWorkspace(<GeneralPage />);
  type(nameField(), "Apex");
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(nameField()).toHaveValue("Acme");
  expect(saveButton()).toHaveAttribute("aria-disabled", "true");
});

it("shows a member the settings and who can change them", () => {
  renderInWorkspace(<GeneralPage />, "member");
  expect(screen.getByText(/Read only/)).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Save changes" })
  ).not.toBeInTheDocument();
  expect(nameField()).toHaveAttribute("readonly");
});
