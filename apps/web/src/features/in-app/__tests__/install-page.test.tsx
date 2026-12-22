import { api } from "@reflet/backend/convex/_generated/api";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { InstallPage } from "@/features/in-app/components/install/install-page";
import type { InstallStatus } from "@/features/in-app/lib/install-state";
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
import { aWorkspace } from "@/features/project/testing/workspace-fixture";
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

const { api_admin, install_status } = api.feedback;
const KEY_ID = toId("organizationApiKeys", "website");

const NOTHING_YET: InstallStatus = {
  expectedHost: null,
  firstReport: null,
  lastSeen: null,
  publicKeyActive: true,
  refusedHost: null,
};

const withKey = (isActive: boolean) =>
  answer(api_admin.getApiKeys, [
    {
      allowedDomains: ["acme.com"],
      apiKeyId: KEY_ID,
      canDelete: true,
      createdAt: 0,
      deactivatedAt: null,
      isActive,
      lastUsedAt: undefined,
      name: "Website",
      publicKey: "fb_pub_1",
      rateLimit: undefined,
      secretCreatedAt: 0,
      source: "dashboard",
      tagId: undefined,
    },
  ]);

beforeEach(() => {
  resetBackend();
  withKey(true);
  answer(install_status.get, NOTHING_YET);
  answer(api.organizations.queries.getBySlug, aWorkspace());
});

it("gives an agent and a terminal the real key", () => {
  renderInWorkspace(<InstallPage />);
  expect(
    screen.getByRole("button", { name: "Copy prompt for your agent" })
  ).toBeVisible();
  expect(screen.getByText(/reflet-cli init.*fb_pub_1/)).toBeVisible();
  expect(
    screen.getByText("Waiting for the first report from your app")
  ).toBeVisible();
});

it("makes the first key by itself, and says when it can’t", async () => {
  sent.mockRejectedValue(new Error("offline"));
  answer(api_admin.getApiKeys, []);
  renderInWorkspace(<InstallPage />);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Reflet couldn’t create one"
  );
  expect(sentTo(api_admin.ensurePublicKey)).toEqual([
    { organizationId: ORG_ID },
  ]);
});

it("warns that a key is off before anybody pastes it", () => {
  withKey(false);
  renderInWorkspace(<InstallPage />);
  expect(screen.getByText(/Website is off/)).toBeVisible();
});

it("allows a refused site from where people wait for it", async () => {
  answer(install_status.get, {
    ...NOTHING_YET,
    refusedHost: { at: 0, host: "app.acme.com" },
  });
  renderInWorkspace(<InstallPage />);
  fireEvent.click(screen.getByRole("button", { name: "Allow this domain" }));
  fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
  await waitFor(() =>
    expect(sentTo(api_admin.updateApiKeySettings)).toEqual([
      expect.objectContaining({ allowedDomains: ["acme.com", "app.acme.com"] }),
      expect.objectContaining({ allowedDomains: ["acme.com"] }),
    ])
  );
});

it("turns live with the first report, and opens it", () => {
  answer(install_status.get, {
    ...NOTHING_YET,
    firstReport: {
      at: 0,
      feedbackId: toId("feedback", "first"),
      hasScreenshot: true,
      host: "acme.com",
      sdkVersion: null,
      title: "It works",
    },
  });
  renderInWorkspace(<InstallPage />);
  expect(
    screen.getByText("First report received from acme.com, with a screenshot")
  ).toBeVisible();
  expect(screen.getByRole("link", { name: "Open the report" })).toHaveAttribute(
    "href",
    "/dashboard/acme/feedback/first"
  );
});

it("sends a member to an admin instead of asking for keys", () => {
  renderInWorkspace(<InstallPage />, "member");
  expect(screen.getByText(/only admins see the keys/)).toBeVisible();
  expect(
    screen.queryByRole("button", { name: /Copy prompt/ })
  ).not.toBeInTheDocument();
});

it("says that a private portal hides the script tag", () => {
  answer(api.organizations.queries.getBySlug, aWorkspace({ isPublic: false }));
  renderInWorkspace(<InstallPage />);
  expect(screen.getByText(/the script tag widget stays hidden/)).toBeVisible();
});
