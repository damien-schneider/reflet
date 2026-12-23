import { api } from "@reflet/backend/convex/_generated/api";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { GitHubPage } from "@/features/github/components/github-page";
import type {
  GitHubStatus,
  IssueSyncState,
} from "@/features/github/lib/github-connection";
import {
  ORG_ID,
  renderInWorkspace,
} from "@/features/project/testing/render-in-workspace";
import { toId } from "@/lib/convex-helpers";
import { signInAs } from "@/testing/fake-auth-client";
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
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const { client_actions, issue_mappings, issues, mutations, queries } =
  api.integrations.github;
const MAPPING_ID = toId("githubLabelMappings", "bug");

const NOT_CONNECTED: GitHubStatus = {
  autoSyncEnabled: false,
  hasRepository: false,
  hasWebhook: false,
  isConnected: false,
};

const CONNECTED = {
  accountAvatarUrl: undefined,
  accountLogin: "acme",
  autoSyncEnabled: false,
  hasRepository: true,
  hasWebhook: false,
  isConnected: true,
  isOwnerLeft: false,
  lastSyncAt: undefined,
  lastSyncError: undefined,
  lastSyncStatus: undefined,
  linkedByUserId: "maya",
  repositoryFullName: "acme/app",
  webhookCleanupError: undefined,
} satisfies GitHubStatus;

const ISSUES: IssueSyncState = {
  autoSync: true,
  importedCount: 0,
  isEnabled: true,
  lastSyncAt: undefined,
  lastSyncError: undefined,
  lastSyncStatus: undefined,
  mappingsCount: 1,
  promoteStatus: undefined,
  promoteTrigger: "manual",
  syncedIssuesCount: 0,
};

beforeEach(() => {
  resetConvex();
  signInAs({ id: "maya" });
  visit("/dashboard/acme/project/github");
  answer(queries.getConnectionStatus, CONNECTED);
  answer(queries.listGithubReleases, []);
  answer(issues.getIssueSyncStatus, ISSUES);
  answer(issues.getLabelMappings, [
    {
      _creationTime: 0,
      _id: MAPPING_ID,
      autoSync: true,
      createdAt: 0,
      defaultStatus: "open",
      githubConnectionId: toId("githubConnections", "acme"),
      githubLabelColor: "d73a4a",
      githubLabelName: "bug",
      organizationId: ORG_ID,
      syncClosedIssues: false,
      tagColor: undefined,
      tagName: undefined,
      updatedAt: 0,
    },
  ]);
  answer(api.organizations.statuses.list, []);
});

it("leads an admin to GitHub, and a member to an admin", () => {
  answer(queries.getConnectionStatus, NOT_CONNECTED);
  const page = renderInWorkspace(<GitHubPage />, "admin");
  expect(screen.getByRole("link", { name: "Connect GitHub" })).toHaveAttribute(
    "href",
    "/api/github/install?organizationId=org&orgSlug=acme"
  );
  page.unmount();

  renderInWorkspace(<GitHubPage />, "member");
  expect(
    screen.queryByRole("link", { name: "Connect GitHub" })
  ).not.toBeInTheDocument();
  expect(screen.getByText(/connect GitHub/)).toBeVisible();
});

it("says why nothing is connected after a visit to GitHub", () => {
  answer(queries.getConnectionStatus, NOT_CONNECTED);
  visit("/dashboard/acme/project/github?problem=needs_owner");
  renderInWorkspace(<GitHubPage />, "admin");
  expect(screen.getByText(/asked an owner of your organization/)).toBeVisible();
});

it("explains why everything stopped when its owner left", () => {
  answer(queries.getConnectionStatus, {
    ...CONNECTED,
    isConnected: false,
    isOwnerLeft: true,
  });
  renderInWorkspace(<GitHubPage />, "member");
  expect(
    screen.getByText(/The person who connected GitHub left/)
  ).toHaveTextContent("Ask an admin to reconnect it.");
});

it("tells GitHub where to send releases before it promises them", async () => {
  renderInWorkspace(<GitHubPage />);
  fireEvent.click(
    screen.getByRole("switch", { name: "Bring in new releases" })
  );
  await waitFor(() =>
    expect(sentTo(mutations.toggleAutoSync)).toEqual([
      { enabled: true, organizationId: ORG_ID },
    ])
  );
  expect(sentTo(client_actions.setupWebhook)).toHaveLength(1);
});

it("stays off, and says why, when GitHub refuses", async () => {
  refuse(
    client_actions.setupWebhook,
    new Error("Resource not accessible by integration")
  );
  renderInWorkspace(<GitHubPage />);
  const releases = screen.getByRole("switch", {
    name: "Bring in new releases",
  });
  fireEvent.click(releases);
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(releases).not.toBeChecked();
  expect(sentTo(mutations.toggleAutoSync)).toHaveLength(0);
});

it("removes a label rule at once and puts the same one back", async () => {
  renderInWorkspace(<GitHubPage />);
  fireEvent.click(
    screen.getByRole("button", { name: "Remove the rule for bug" })
  );
  fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
  await waitFor(() =>
    expect(sentTo(issue_mappings.upsertLabelMapping)).toEqual([
      expect.objectContaining({
        defaultStatus: "open",
        githubLabelName: "bug",
        organizationId: ORG_ID,
      }),
    ])
  );
  expect(sentTo(issue_mappings.deleteLabelMapping)).toEqual([
    { mappingId: MAPPING_ID },
  ]);
});

it("disconnects only after saying what stops", async () => {
  answer(client_actions.disconnect, { webhookCleanupError: undefined });
  renderInWorkspace(<GitHubPage />);
  fireEvent.click(screen.getByRole("button", { name: "Disconnect" }));
  const dialog = screen.getByRole("alertdialog", {
    name: "Disconnect GitHub?",
  });
  expect(dialog).toHaveTextContent("your label rules are deleted");
  expect(allSent()).toEqual([]);
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Disconnect GitHub" })
  );
  expect(await screen.findByText("GitHub is disconnected")).toBeVisible();
});

it("shows a member what syncs, with nothing to change", () => {
  renderInWorkspace(<GitHubPage />, "member");
  for (const control of screen.getAllByRole("switch")) {
    expect(control).toBeDisabled();
  }
  expect(
    screen.queryByRole("button", { name: /Disconnect|Remove|Change|Add/ })
  ).not.toBeInTheDocument();
});
