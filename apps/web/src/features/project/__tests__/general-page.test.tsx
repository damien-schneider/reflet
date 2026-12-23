import { api } from "@reflet/backend/convex/_generated/api";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, expect, it, vi } from "vitest";
import { GeneralPage } from "@/features/project/components/general/general-page";
import {
  ORG_ID,
  renderInWorkspace,
} from "@/features/project/testing/render-in-workspace";
import { aWorkspace } from "@/features/project/testing/workspace-fixture";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";
import { router, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { update } = api.organizations.mutations;

beforeEach(() => {
  resetConvex();
  visit("/dashboard/acme/project/general");
  answer(api.organizations.queries.getBySlug, aWorkspace());
  answer(api.feedback.stale.getSettings, { settings: undefined });
  answer(api.organizations.statuses.list, []);
});

const nameField = () => screen.getByRole("textbox", { name: "Name" });
const saveButton = () => screen.getByRole("button", { name: "Save changes" });

const type = (field: HTMLElement, value: string) =>
  fireEvent.change(field, { target: { value } });

it("saves only what changed, and says so", async () => {
  renderInWorkspace(<GeneralPage />);
  expect(saveButton()).toBeDisabled();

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
  let finishSaving: (id: typeof ORG_ID) => void = () => undefined;
  const saving = new Promise<typeof ORG_ID>((resolve) => {
    finishSaving = resolve;
  });
  answer(update, () => saving);
  renderInWorkspace(<GeneralPage />);

  type(nameField(), "Acme Labs");
  fireEvent.click(saveButton());
  type(nameField(), "Acme Labs Inc");
  await act(async () => {
    finishSaving(ORG_ID);
    await saving;
  });

  expect(nameField()).toHaveValue("Acme Labs Inc");
  expect(saveButton()).toBeEnabled();
  expect(screen.queryByText("Saved")).not.toBeInTheDocument();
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

it("moves to the new address after saving it", async () => {
  renderInWorkspace(<GeneralPage />);
  type(screen.getByRole("textbox", { name: "Address" }), "Apex Labs");
  fireEvent.keyDown(window, { ctrlKey: true, key: "s" });

  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith(
      "/dashboard/apex-labs/project/general"
    )
  );
});

it("stays on another page of the workspace, at its new address", async () => {
  let finish = () => {
    // Replaced by the request below.
  };
  answer(
    update,
    () =>
      new Promise((resolve) => {
        finish = () => resolve(ORG_ID);
      })
  );
  renderInWorkspace(<GeneralPage />);
  type(screen.getByRole("textbox", { name: "Address" }), "Apex Labs");
  fireEvent.click(saveButton());
  visit("/dashboard/acme/roadmap?q=dark");
  await act(async () => finish());

  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith(
      "/dashboard/apex-labs/roadmap?q=dark"
    )
  );
});

it("does not save a workspace without a name", () => {
  renderInWorkspace(<GeneralPage />);
  type(nameField(), "");
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Give the workspace a name."
  );
  expect(saveButton()).toBeDisabled();
});

it("puts everything back with Discard", () => {
  renderInWorkspace(<GeneralPage />);
  type(nameField(), "Apex");
  fireEvent.click(screen.getByRole("button", { name: "Discard" }));
  expect(nameField()).toHaveValue("Acme");
  expect(saveButton()).toBeDisabled();
});

it("shows a member the settings and who can change them", () => {
  renderInWorkspace(<GeneralPage />, "member");
  expect(screen.getByText(/Read only/)).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Save changes" })
  ).not.toBeInTheDocument();
  expect(nameField()).toHaveAttribute("readonly");
});
