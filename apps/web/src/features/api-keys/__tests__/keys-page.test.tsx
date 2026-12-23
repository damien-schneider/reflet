import { api } from "@reflet/backend/convex/_generated/api";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, expect, it, vi } from "vitest";
import { KeysPage } from "@/features/api-keys/components/keys-page";
import type { WorkspaceKey } from "@/features/api-keys/lib/key-facts";
import {
  ORG_ID,
  renderInWorkspace,
} from "@/features/project/testing/render-in-workspace";
import { toId } from "@/lib/convex-helpers";
import {
  allSent,
  answer,
  answerPart,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { api_admin } = api.feedback;
const KEY_ID = toId("organizationApiKeys", "website");

const aKey = (edits: Partial<WorkspaceKey> = {}): WorkspaceKey => ({
  allowedDomains: ["acme.com"],
  apiKeyId: KEY_ID,
  canDelete: true,
  createdAt: 0,
  deactivatedAt: null,
  isActive: true,
  lastUsedAt: undefined,
  name: "Website",
  publicKey: "fb_pub_1",
  rateLimit: undefined,
  secretCreatedAt: 0,
  source: "dashboard",
  tagId: undefined,
  ...edits,
});

/** The new key is in the list by the time its secret arrives. */
const creates = () =>
  answerPart(api_admin.generateApiKeys, () => {
    answer(api_admin.getApiKeys, [aKey({ name: "Staging" })]);
    return { apiKeyId: KEY_ID, publicKey: "fb_pub_2", secretKey: "fb_sec_2" };
  });

const press = (name: RegExp | string) =>
  fireEvent.click(screen.getByRole("button", { name }));

/** What is under a key: its secret and its sites. */
const openKey = (key: WorkspaceKey) => {
  answer(api_admin.getApiKeys, [key]);
  renderInWorkspace(<KeysPage />);
  press(/^Website/);
};

beforeEach(() => {
  resetConvex();
  visit("/dashboard/acme/project/api-keys");
});

it("has one way to start when there is no key", () => {
  answer(api_admin.getApiKeys, []);
  renderInWorkspace(<KeysPage />);
  expect(screen.getAllByRole("button", { name: "New key" })).toHaveLength(1);
});

it("asks for a name, then shows the secret until it is saved", async () => {
  answer(api_admin.getApiKeys, []);
  creates();
  renderInWorkspace(<KeysPage />);
  press("New key");
  const dialog = screen.getByRole("dialog", { name: "New key" });

  fireEvent.click(within(dialog).getByRole("button", { name: "Create key" }));
  const name = within(dialog).getByRole("textbox", { name: "Name" });
  expect(name).toBeInvalid();
  expect(name).toHaveAccessibleDescription(/^Give the key a name/);
  expect(name).toHaveFocus();
  expect(allSent()).toEqual([]);

  fireEvent.change(name, { target: { value: " Staging " } });
  expect(name).toBeValid();
  fireEvent.click(within(dialog).getByRole("button", { name: "Create key" }));

  const card = await screen.findByRole("region", {
    name: "Save the secret key for Staging now",
  });
  expect(within(card).getByText("fb_sec_2")).toBeVisible();
  await waitFor(() => expect(dialog).not.toBeInTheDocument());
  expect(card).toHaveFocus();
  expect(sentTo(api_admin.generateApiKeys)).toEqual([
    {
      allowedDomains: undefined,
      name: "Staging",
      organizationId: ORG_ID,
      source: "dashboard",
    },
  ]);

  fireEvent.click(within(card).getByRole("button", { name: "I saved it" }));
  expect(screen.queryByText("fb_sec_2")).not.toBeInTheDocument();
});

it("puts the secret away when a teammate deletes the key", async () => {
  answer(api_admin.getApiKeys, []);
  creates();
  renderInWorkspace(<KeysPage />);
  press("New key");
  const dialog = within(screen.getByRole("dialog", { name: "New key" }));
  fireEvent.change(dialog.getByRole("textbox", { name: "Name" }), {
    target: { value: "Staging" },
  });
  fireEvent.click(dialog.getByRole("button", { name: "Create key" }));
  expect(await screen.findByText("fb_sec_2")).toBeVisible();

  answer(api_admin.getApiKeys, []);
  expect(screen.queryByText("fb_sec_2")).not.toBeInTheDocument();
});

it("limits a new key to the site that is still in the field", async () => {
  answer(api_admin.getApiKeys, []);
  creates();
  renderInWorkspace(<KeysPage />);
  press("New key");
  const dialog = within(screen.getByRole("dialog", { name: "New key" }));
  const type = (name: string, value: string) =>
    fireEvent.change(dialog.getByRole("textbox", { name }), {
      target: { value },
    });
  type("Name", "Shop");
  type("Allowed domains, optional", "not a site");
  fireEvent.click(dialog.getByRole("button", { name: "Create key" }));
  expect(
    dialog.getByRole("textbox", { name: "Allowed domains, optional" })
  ).toHaveAccessibleDescription(/like example\.com/);
  expect(allSent()).toEqual([]);

  type("Allowed domains, optional", "https://shop.example.com/");
  fireEvent.click(dialog.getByRole("button", { name: "Create key" }));
  await waitFor(() =>
    expect(sentTo(api_admin.generateApiKeys)).toEqual([
      expect.objectContaining({ allowedDomains: ["shop.example.com"] }),
    ])
  );
});

it("starts in the name, and goes back to the button when it closes", async () => {
  answer(api_admin.getApiKeys, []);
  renderInWorkspace(<KeysPage />);
  const button = screen.getByRole("button", { name: "New key" });
  button.focus();
  fireEvent.click(button);
  const name = screen.getByRole("textbox", { name: "Name" });
  await waitFor(() => expect(name).toHaveFocus());

  fireEvent.keyDown(name, { key: "Escape" });
  await waitFor(() => expect(button).toHaveFocus());
});

it("turns a key off at once and offers the way back", async () => {
  answer(api_admin.getApiKeys, [aKey()]);
  renderInWorkspace(<KeysPage />);
  fireEvent.click(screen.getByRole("switch", { name: "Website is active" }));
  fireEvent.click(await screen.findByRole("button", { name: "Undo" }));

  await waitFor(() =>
    expect(sentTo(api_admin.updateApiKeySettings)).toEqual([
      expect.objectContaining({ apiKeyId: KEY_ID, isActive: false }),
      expect.objectContaining({ apiKeyId: KEY_ID, isActive: true }),
    ])
  );
});

it("adds a pasted address as a domain, and explains a wrong one", async () => {
  openKey(aKey());
  const field = screen.getByRole("textbox", { name: "Allowed domains" });

  fireEvent.change(field, { target: { value: "not a site" } });
  fireEvent.keyDown(field, { key: "Enter" });
  expect(screen.getByRole("alert")).toHaveTextContent("example.com");

  fireEvent.change(field, { target: { value: "https://app.acme.com/start" } });
  fireEvent.keyDown(field, { key: "Enter" });
  await waitFor(() =>
    expect(sentTo(api_admin.updateApiKeySettings)).toEqual([
      expect.objectContaining({ allowedDomains: ["acme.com", "app.acme.com"] }),
    ])
  );
});

it("regenerates and deletes only after saying what breaks", async () => {
  openKey(aKey());
  press("Regenerate");
  const dialog = screen.getByRole("alertdialog", {
    name: "Regenerate the secret key of Website?",
  });
  expect(dialog).toHaveTextContent("stops working at once");
  expect(allSent()).toEqual([]);

  refuse(
    api_admin.regenerateSecretKey,
    new ConvexError("This key was deleted")
  );
  fireEvent.click(within(dialog).getByRole("button", { name: "Regenerate" }));
  // An error is on the toast and, for screen readers, in an alert beside it.
  const [message] = await screen.findAllByText("This key was deleted");
  expect(message).toBeVisible();
  expect(sentTo(api_admin.regenerateSecretKey)).toHaveLength(1);
});

it("does not offer an admin the delete that only an owner may do", () => {
  openKey(aKey({ canDelete: false }));
  expect(
    screen.queryByRole("button", { name: "Delete key" })
  ).not.toBeInTheDocument();
  expect(screen.getByText(/Only the owner can delete a key/)).toBeVisible();
});

it("tells a member who can help, and shows no key", () => {
  renderInWorkspace(<KeysPage />, "member");
  expect(
    screen.queryByRole("button", { name: "New key" })
  ).not.toBeInTheDocument();
  expect(screen.getByText(/show or create a key/)).toBeVisible();
});
