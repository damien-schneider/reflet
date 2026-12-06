import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WebhooksSettings } from "./webhooks-settings";

const mockUseQuery = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockSendTest = vi.fn();

const mutationMocks: Record<string, typeof mockCreate> = {
  "webhooks.create": mockCreate,
  "webhooks.sendTest": mockSendTest,
  "webhooks.update": mockUpdate,
};

vi.mock("convex/react", () => ({
  useMutation: (name: unknown) => mutationMocks[String(name)] ?? vi.fn(),
  useQuery: (name: unknown) => mockUseQuery(name),
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    webhooks: {
      mutations: {
        create: "webhooks.create",
        remove: "webhooks.remove",
        sendTest: "webhooks.sendTest",
        update: "webhooks.update",
      },
      queries: {
        list: "webhooks.list",
        listDeliveries: "webhooks.listDeliveries",
      },
    },
  },
}));

vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock("@ctrl-ui/react/ui/switch", () => ({
  Switch: ({
    checked,
    onCheckedChange,
    ...rest
  }: {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    "aria-label"?: string;
  }) => (
    <input
      aria-label={rest["aria-label"]}
      checked={checked}
      onChange={(event) => onCheckedChange(event.target.checked)}
      type="checkbox"
    />
  ),
}));

vi.mock("@ctrl-ui/react/ui/alert-dialog", () => ({
  AlertDialog: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  AlertDialogClose: ({ children }: { children: React.ReactNode }) => (
    <button type="button">{children}</button>
  ),
  AlertDialogContent: () => null,
  AlertDialogDescription: () => null,
  AlertDialogFooter: () => null,
  AlertDialogHeader: () => null,
  AlertDialogTitle: () => null,
}));

const organizationId = "org_1" as never;

describe("WebhooksSettings", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("shows the signing secret once after creating a webhook", async () => {
    mockUseQuery.mockReturnValue([]);
    mockCreate.mockResolvedValue({ secret: "whsec_once", webhookId: "wh_1" });

    render(<WebhooksSettings organizationId={organizationId} />);

    fireEvent.change(screen.getByLabelText("Webhook URL"), {
      target: { value: "https://example.com/hook" },
    });
    fireEvent.click(screen.getByLabelText("feedback.status_changed"));
    fireEvent.click(screen.getByRole("button", { name: "Add webhook" }));

    await waitFor(() => {
      expect(screen.getByText("whsec_once")).toBeInTheDocument();
    });
    expect(mockCreate).toHaveBeenCalledWith({
      description: undefined,
      events: [
        "feedback.created",
        "feedback.github_issue_created",
        "survey.response.completed",
      ],
      organizationId,
      url: "https://example.com/hook",
    });

    fireEvent.click(screen.getByRole("button", { name: "I’ve saved it" }));
    expect(screen.queryByText("whsec_once")).toBeNull();
  });

  it("disables submit until a URL and at least one event are set", () => {
    mockUseQuery.mockReturnValue([]);

    render(<WebhooksSettings organizationId={organizationId} />);

    const submit = screen.getByRole("button", { name: "Add webhook" });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Webhook URL"), {
      target: { value: "https://example.com/hook" },
    });
    expect(submit).toBeEnabled();

    for (const event of [
      "feedback.created",
      "feedback.status_changed",
      "feedback.github_issue_created",
      "survey.response.completed",
    ]) {
      fireEvent.click(screen.getByLabelText(event));
    }
    expect(submit).toBeDisabled();
  });

  const webhook = (overrides: Record<string, unknown>) => ({
    _creationTime: 1,
    _id: "wh_1",
    consecutiveFailures: 0,
    createdAt: 1,
    events: ["feedback.created"],
    isActive: true,
    organizationId: "org_1",
    pausedAutomatically: false,
    updatedAt: 1,
    url: "https://example.com/hook",
    ...overrides,
  });

  const withWebhooks = (webhooks: unknown[]) =>
    mockUseQuery.mockImplementation((name: unknown) =>
      name === "webhooks.list" ? webhooks : []
    );

  it("does not claim a manually paused webhook was paused automatically", () => {
    withWebhooks([
      webhook({ consecutiveFailures: 3, isActive: false }),
      webhook({
        _id: "wh_2",
        consecutiveFailures: 20,
        isActive: false,
        pausedAutomatically: true,
        url: "https://example.com/other",
      }),
    ]);

    render(<WebhooksSettings organizationId={organizationId} />);

    expect(screen.getByText("3 consecutive failures")).toBeInTheDocument();
    expect(
      screen.getByText("20 consecutive failures. Paused automatically.")
    ).toBeInTheDocument();
  });

  it("edits the events of an existing webhook", async () => {
    withWebhooks([webhook({})]);
    mockUpdate.mockResolvedValue(null);

    render(<WebhooksSettings organizationId={organizationId} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Edit events for https://example.com/hook",
      })
    );
    const editor = screen.getAllByLabelText("feedback.status_changed").at(-1);
    if (!editor) {
      throw new Error("events editor did not open");
    }
    fireEvent.click(editor);
    fireEvent.click(screen.getByRole("button", { name: "Save events" }));

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith({
        events: ["feedback.created", "feedback.status_changed"],
        webhookId: "wh_1",
      });
    });
  });

  it("sends a test event to an endpoint", async () => {
    withWebhooks([webhook({ isActive: false })]);
    mockSendTest.mockResolvedValue("delivery_1");

    render(<WebhooksSettings organizationId={organizationId} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Send a test event to https://example.com/hook",
      })
    );

    await waitFor(() => {
      expect(mockSendTest).toHaveBeenCalledWith({ webhookId: "wh_1" });
    });
  });
});
