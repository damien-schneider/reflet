import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getFunctionName } from "convex/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const server = vi.hoisted(() => ({
  answers: {} as Record<string, unknown>,
  update: vi.fn(),
}));
const push = vi.hoisted(() => ({
  isLoading: false,
  isSubscribed: false,
  isSupported: true,
  permissionState: "default",
  subscribe: vi.fn(),
  unsubscribe: vi.fn(),
}));

vi.mock("convex/react", () => ({
  useMutation: () =>
    Object.assign(server.update, {
      withOptimisticUpdate: () => server.update,
    }),
  useQuery: (query: Parameters<typeof getFunctionName>[0]) =>
    server.answers[getFunctionName(query)],
}));
vi.mock("@/hooks/use-push-notifications", () => ({
  usePushNotifications: () => push,
}));
vi.mock("@ctrl-ui/react/ui/toast", () => ({ toast: { error: vi.fn() } }));

import { toast } from "@ctrl-ui/react/ui/toast";
import { NotificationSettings } from "@/features/account/components/notifications/notification-settings";

const PREFERENCES = "notifications/preferences:getPreferences";
const DEVICES = "notifications/push_queries:getUserSubscriptions";
const phone = {
  _id: "sub1",
  createdAt: Date.now() - 86_400_000,
  endpoint: "https://push.example.com",
  userAgent: "Chrome/120 Mobile",
};

const pushSwitch = () =>
  screen.getByRole("switch", { name: "Push notifications" });

beforeEach(() => {
  vi.clearAllMocks();
  server.answers = { [DEVICES]: [], [PREFERENCES]: { pushEnabled: false } };
  Object.assign(push, {
    isSubscribed: false,
    isSupported: true,
    permissionState: "default",
  });
});

describe("push", () => {
  it.each([
    [{ isSupported: false }, /This browser can’t get push notifications/],
    [
      { permissionState: "denied" },
      /Notifications are blocked in this browser/,
    ],
  ])("says why this browser can't be added", (state, text) => {
    Object.assign(push, state);
    render(<NotificationSettings />);
    expect(screen.getByText(text)).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Add this browser" })
    ).toBeNull();
  });

  it("adds this browser when it is turned on", async () => {
    push.subscribe.mockResolvedValue(true);
    render(<NotificationSettings />);
    await userEvent.setup().click(pushSwitch());

    expect(push.subscribe).toHaveBeenCalled();
    expect(server.update).toHaveBeenCalledWith({ pushEnabled: true });
  });

  it("stays off and says so when no device could be added", async () => {
    push.subscribe.mockResolvedValue(false);
    render(<NotificationSettings />);
    await userEvent.setup().click(pushSwitch());

    expect(server.update).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalled();
  });

  it("keeps this browser on the list when it is turned off for the account", async () => {
    push.isSubscribed = true;
    server.answers[PREFERENCES] = { pushEnabled: true };
    server.answers[DEVICES] = [phone];
    render(<NotificationSettings />);
    await userEvent.setup().click(pushSwitch());

    expect(server.update).toHaveBeenCalledWith({ pushEnabled: false });
    expect(push.unsubscribe).not.toHaveBeenCalled();
  });

  it("is on for the account although this browser isn't added", () => {
    server.answers[PREFERENCES] = { pushEnabled: true };
    server.answers[DEVICES] = [phone];
    render(<NotificationSettings />);

    expect(pushSwitch()).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("button", { name: "Add this browser" })
    ).toBeVisible();
    expect(screen.getByRole("list", { name: "Added devices" })).toBeVisible();
  });

  it("removes one device by its name", async () => {
    server.answers[DEVICES] = [phone];
    render(<NotificationSettings />);
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Remove Chrome on Mobile" }));

    expect(server.update).toHaveBeenCalledWith({ endpoint: phone.endpoint });
  });

  it("asks what to push about only while push is on", () => {
    render(<NotificationSettings />);
    expect(screen.queryByRole("switch", { name: "New requests" })).toBeNull();
  });
});

it.each([
  ["A new request comes in", { emailOnNewFeedback: false }],
  ["A customer writes", { emailOnInboxMessage: false }],
  ["Weekly digest", { emailOnWeeklyDigest: false }],
  ["A request shipped", { emailOnFeedbackShipped: false }],
  ["New requests", { notifyOnNewFeedback: false }],
  ["Stage changes", { notifyOnStatusChange: false }],
])("turning off “%s” saves it", async (name, patch) => {
  server.answers[PREFERENCES] = { pushEnabled: true };
  render(<NotificationSettings />);
  await userEvent.setup().click(screen.getByRole("switch", { name }));
  expect(server.update).toHaveBeenCalledWith(patch);
});
