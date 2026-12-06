import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockListRepositories = vi.fn().mockResolvedValue([]);
const mockListLabels = vi.fn().mockResolvedValue([]);
const mockTriggerReleaseSync = vi.fn().mockResolvedValue(undefined);
const mockSyncIssues = vi.fn().mockResolvedValue(undefined);
const mockSetupWebhook = vi.fn().mockResolvedValue(undefined);

vi.mock("convex/react", () => ({
  useAction: vi.fn((ref) => {
    const name = String(ref);
    if (name.includes("listRepositories")) {
      return mockListRepositories;
    }
    if (name.includes("listLabels")) {
      return mockListLabels;
    }
    if (name.includes("syncIssues")) {
      return mockSyncIssues;
    }
    if (name.includes("setupWebhook")) {
      return mockSetupWebhook;
    }
    return vi.fn();
  }),
  useMutation: vi.fn(() => mockTriggerReleaseSync),
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    changelog: {
      actions: {
        triggerGithubSync: "changelog.actions.triggerGithubSync",
      },
    },
    integrations: {
      github: {
        client_actions: {
          listLabels: "integrations.github.client_actions.listLabels",
          listRepositories:
            "integrations.github.client_actions.listRepositories",
          setupWebhook: "integrations.github.client_actions.setupWebhook",
          syncIssues: "integrations.github.client_actions.syncIssues",
        },
      },
    },
  },
}));

vi.mock("@/lib/analytics", () => ({
  capture: vi.fn(),
}));

const toastMock = vi.hoisted(() => ({
  error: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
}));
vi.mock("@ctrl-ui/react/ui/toast", () => ({ toast: toastMock }));

import { useGitHubSettings } from "./use-github-settings";

beforeEach(() => {
  mockListRepositories.mockResolvedValue([]);
  mockListLabels.mockResolvedValue([]);
  mockTriggerReleaseSync.mockResolvedValue(undefined);
  mockSyncIssues.mockResolvedValue(undefined);
  mockSetupWebhook.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const defaultProps = {
  deleteLabelMapping: vi.fn().mockResolvedValue(undefined),
  disconnect: vi.fn().mockResolvedValue({}),
  hasRepository: true,
  hasWebhook: false,
  isConnected: true,
  orgId: "org1" as never,
  orgSlug: "my-org",
  selectRepository: vi.fn().mockResolvedValue(undefined),
  toggleAutoSync: vi.fn().mockResolvedValue(undefined),
  toggleIssuesSync: vi.fn().mockResolvedValue(undefined),
  upsertLabelMapping: vi.fn().mockResolvedValue(undefined),
  userId: "user_123",
};

describe("useGitHubSettings", () => {
  it("fetchRepositories calls listRepositories action", async () => {
    mockListRepositories.mockResolvedValueOnce([
      {
        defaultBranch: "main",
        description: null,
        fullName: "org/repo",
        id: "r1",
        isPrivate: false,
        name: "repo",
      },
    ]);

    const { result } = renderHook(() => useGitHubSettings(defaultProps));

    await act(async () => {
      await result.current.fetchRepositories();
    });

    expect(mockListRepositories).toHaveBeenCalledWith({
      organizationId: "org1",
    });
    expect(result.current.repositories).toHaveLength(1);
  });

  it("connectHref contains install URL with org param and no user id", () => {
    const { result } = renderHook(() => useGitHubSettings(defaultProps));

    expect(result.current.connectHref).toContain("/api/github/install");
    expect(result.current.connectHref).toContain("organizationId=org1");
    expect(result.current.connectHref).not.toContain("userId");
  });

  it("handleDisconnect calls disconnect without warning when the webhook is gone", async () => {
    toastMock.warning.mockClear();
    toastMock.error.mockClear();
    const disconnect = vi.fn().mockResolvedValue({});
    const { result } = renderHook(() =>
      useGitHubSettings({ ...defaultProps, disconnect })
    );

    await act(async () => {
      await result.current.handleDisconnect();
    });

    expect(disconnect).toHaveBeenCalledWith({
      organizationId: "org1",
    });
    expect(toastMock.warning).not.toHaveBeenCalled();
    expect(toastMock.error).not.toHaveBeenCalled();
  });

  it("handleDisconnect tells the admin which webhook is left on GitHub", async () => {
    const webhookCleanupError =
      "Reflet couldn't remove its webhook from acme/app (GitHub answered 403 Forbidden). Delete it in that repository's Settings → Webhooks.";
    const disconnect = vi.fn().mockResolvedValue({ webhookCleanupError });
    const { result } = renderHook(() =>
      useGitHubSettings({ ...defaultProps, disconnect })
    );

    await act(async () => {
      await result.current.handleDisconnect();
    });

    expect(toastMock.warning).toHaveBeenCalledWith(
      "GitHub disconnected, but its webhook is still there",
      { description: webhookCleanupError }
    );
  });

  it("handleSyncReleases schedules a release sync", async () => {
    const { result } = renderHook(() => useGitHubSettings(defaultProps));

    await act(async () => {
      await result.current.handleSyncReleases();
    });

    expect(mockTriggerReleaseSync).toHaveBeenCalledWith({
      organizationId: "org1",
    });
  });

  it("handleSetup calls setupWebhook action", async () => {
    const { result } = renderHook(() => useGitHubSettings(defaultProps));

    await act(async () => {
      await result.current.handleSetup();
    });

    expect(mockSetupWebhook).toHaveBeenCalledWith({
      organizationId: "org1",
    });
  });

  it("handleSetup reports a generic failure without leaking raw errors", async () => {
    mockSetupWebhook.mockRejectedValueOnce(new Error("Details"));

    const { result } = renderHook(() => useGitHubSettings(defaultProps));

    await act(async () => {
      await result.current.handleSetup();
    });

    expect(result.current.webhookSetupError?.code).toBe("SETUP_FAILED");
    expect(result.current.webhookSetupError?.message).not.toContain("Details");
  });

  it("handleSetup flags missing GitHub permissions so the UI can offer a reconnect", async () => {
    mockSetupWebhook.mockRejectedValueOnce(
      new Error(
        "Failed to create webhook: Forbidden - Resource not accessible by integration"
      )
    );

    const { result } = renderHook(() => useGitHubSettings(defaultProps));

    await act(async () => {
      await result.current.handleSetup();
    });

    expect(result.current.webhookSetupError?.code).toBe(
      "GITHUB_PERMISSION_DENIED"
    );
  });

  it("clearWebhookSetupError clears the error", async () => {
    mockSetupWebhook.mockRejectedValueOnce(new Error("err"));

    const { result } = renderHook(() => useGitHubSettings(defaultProps));

    await act(async () => {
      await result.current.handleSetup();
    });
    expect(result.current.webhookSetupError).not.toBeNull();

    act(() => {
      result.current.clearWebhookSetupError();
    });
    expect(result.current.webhookSetupError).toBeNull();
  });

  it("handleToggleAutoSync calls toggleAutoSync", async () => {
    const toggleAutoSync = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useGitHubSettings({
        ...defaultProps,
        hasWebhook: true,
        toggleAutoSync,
      })
    );

    await act(async () => {
      await result.current.handleToggleAutoSync(true);
    });

    expect(toggleAutoSync).toHaveBeenCalledWith({
      enabled: true,
      organizationId: "org1",
    });
  });

  it("handleToggleIssuesSync calls toggleIssuesSync", async () => {
    const toggleIssuesSync = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useGitHubSettings({ ...defaultProps, toggleIssuesSync })
    );

    await act(async () => {
      await result.current.handleToggleIssuesSync(true, false);
    });

    expect(toggleIssuesSync).toHaveBeenCalledWith({
      autoSync: false,
      enabled: true,
      organizationId: "org1",
    });
  });

  it("handleAddLabelMapping calls upsertLabelMapping", async () => {
    const upsertLabelMapping = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useGitHubSettings({ ...defaultProps, upsertLabelMapping })
    );

    await act(async () => {
      await result.current.handleAddLabelMapping({
        autoSync: true,
        githubLabelName: "bug",
      });
    });

    expect(upsertLabelMapping).toHaveBeenCalledWith({
      autoSync: true,
      githubLabelName: "bug",
      organizationId: "org1",
      targetTagId: undefined,
    });
  });

  it("does nothing when orgId is undefined", async () => {
    mockListRepositories.mockClear();
    mockTriggerReleaseSync.mockClear();
    mockSetupWebhook.mockClear();
    const { result } = renderHook(() =>
      useGitHubSettings({ ...defaultProps, orgId: undefined })
    );

    await act(async () => {
      await result.current.fetchRepositories();
      await result.current.handleSyncReleases();
      await result.current.handleSetup();
      await result.current.handleDisconnect();
    });

    expect(mockListRepositories).not.toHaveBeenCalled();
    expect(mockTriggerReleaseSync).not.toHaveBeenCalled();
    expect(mockSetupWebhook).not.toHaveBeenCalled();
  });

  it("fetchLabels calls listLabels action", async () => {
    mockListLabels.mockResolvedValueOnce([
      { color: "ff0000", description: null, id: "l1", name: "bug" },
    ]);

    const { result } = renderHook(() => useGitHubSettings(defaultProps));

    await act(async () => {
      await result.current.fetchLabels();
    });

    expect(mockListLabels).toHaveBeenCalledWith({
      organizationId: "org1",
    });
    expect(result.current.githubLabels).toHaveLength(1);
  });

  it("handleToggleAutoSync sets up webhook when not present", async () => {
    const toggleAutoSync = vi.fn().mockResolvedValue(undefined);

    const { result } = renderHook(() =>
      useGitHubSettings({
        ...defaultProps,
        hasWebhook: false,
        toggleAutoSync,
      })
    );

    await act(async () => {
      await result.current.handleToggleAutoSync(true);
    });

    // Should call setup first since there's no webhook
    expect(mockSetupWebhook).toHaveBeenCalledWith({
      organizationId: "org1",
    });
  });

  it("handleSelectRepository calls the function without error", async () => {
    mockListRepositories.mockResolvedValueOnce([
      {
        defaultBranch: "main",
        description: null,
        fullName: "owner/repo",
        id: "r1",
        isPrivate: false,
        name: "repo",
      },
    ]);

    const { result } = renderHook(() => useGitHubSettings(defaultProps));

    await act(async () => {
      await result.current.fetchRepositories();
    });

    // Select the repo
    act(() => {
      result.current.setSelectedRepo("r1");
    });

    await act(async () => {
      await result.current.handleSelectRepository();
    });

    expect(defaultProps.selectRepository).toHaveBeenCalledWith({
      defaultBranch: "main",
      organizationId: "org1",
      repositoryFullName: "owner/repo",
      repositoryId: "r1",
    });
  });

  it("handleChangeRepository reloads the organization's repositories", async () => {
    mockListRepositories.mockClear();
    const { result } = renderHook(() => useGitHubSettings(defaultProps));

    await act(async () => {
      await result.current.handleChangeRepository();
    });

    expect(mockListRepositories).toHaveBeenCalledWith({
      organizationId: "org1",
    });
  });
});
