import { api } from "@reflet/backend/convex/_generated/api";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, expect, it, vi } from "vitest";
import { GeneralPage } from "@/features/project/components/general/general-page";
import {
  answer,
  resetBackend,
  sent,
  sentTo,
} from "@/features/project/testing/fake-backend";
import { router } from "@/features/project/testing/fake-navigation";
import {
  ORG_ID,
  renderInWorkspace,
} from "@/features/project/testing/render-in-workspace";
import { aWorkspace } from "@/features/project/testing/workspace-fixture";

vi.mock("convex/react", async () => {
  const { fakeConvex } = await import(
    "@/features/project/testing/fake-backend"
  );
  return fakeConvex;
});
vi.mock("next/navigation", async () => {
  const { fakeNavigation } = await import(
    "@/features/project/testing/fake-navigation"
  );
  return fakeNavigation;
});

const { update } = api.organizations.mutations;

beforeEach(() => {
  resetBackend();
  router.replace.mockReset();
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
  let finishSaving: (value: null) => void = () => undefined;
  const saving = new Promise<null>((resolve) => {
    finishSaving = resolve;
  });
  sent.mockReturnValue(saving);
  renderInWorkspace(<GeneralPage />);

  type(nameField(), "Acme Labs");
  fireEvent.click(saveButton());
  type(nameField(), "Acme Labs Inc");
  await act(async () => {
    finishSaving(null);
    await saving;
  });

  expect(nameField()).toHaveValue("Acme Labs Inc");
  expect(saveButton()).toBeEnabled();
  expect(screen.queryByText("Saved")).not.toBeInTheDocument();
});

it("keeps the edits when the server refuses, and says why in plain words", async () => {
  sent.mockRejectedValue(new ConvexError("This slug is already taken"));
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
