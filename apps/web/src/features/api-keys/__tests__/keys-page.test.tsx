import { api } from "@reflet/backend/convex/_generated/api";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, expect, it, vi } from "vitest";
import { KeysPage } from "@/features/api-keys/components/keys-page";
import type { WorkspaceKey } from "@/features/api-keys/lib/key-facts";
import {
  answer,
  resetBackend,
  sent,
  sentTo,
} from "@/features/project/testing/fake-backend";
import {
  ORG_ID,
  renderInWorkspace,
} from "@/features/project/testing/render-in-workspace";
import { toId } from "@/lib/convex-helpers";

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

const press = (name: RegExp | string) =>
  fireEvent.click(screen.getByRole("button", { name }));

/** What is under a key: its secret and its sites. */
const openKey = (key: WorkspaceKey) => {
  answer(api_admin.getApiKeys, [key]);
  renderInWorkspace(<KeysPage />);
  press(/^Website/);
};

beforeEach(resetBackend);

it("has one way to start when there is no key", () => {
  answer(api_admin.getApiKeys, []);
  renderInWorkspace(<KeysPage />);
  expect(screen.getAllByRole("button", { name: "New key" })).toHaveLength(1);
});

it("asks for a name, then shows the secret until it is saved", async () => {
  answer(api_admin.getApiKeys, []);
  sent.mockResolvedValue({ publicKey: "fb_pub_2", secretKey: "fb_sec_2" });
  renderInWorkspace(<KeysPage />);
  press("New key");
  const dialog = screen.getByRole("dialog", { name: "New key" });

  fireEvent.click(within(dialog).getByRole("button", { name: "Create key" }));
  expect(within(dialog).getByRole("alert")).toHaveTextContent("a name");
  expect(sent).not.toHaveBeenCalled();

  fireEvent.change(within(dialog).getByRole("textbox", { name: "Name" }), {
    target: { value: " Staging " },
  });
  fireEvent.click(within(dialog).getByRole("button", { name: "Create key" }));

  const card = await screen.findByRole("region", {
    name: "Save the secret key for Staging now",
  });
  expect(within(card).getByText("fb_sec_2")).toBeVisible();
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
  expect(sent).not.toHaveBeenCalled();

  sent.mockRejectedValue(new ConvexError("This key was deleted"));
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
