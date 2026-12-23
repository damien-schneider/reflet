import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.hoisted(() => ({
  isLoading: false,
  isSubscribed: false,
  isSupported: true,
  permissionState: "default",
  subscribe: vi.fn(),
  unsubscribe: vi.fn(),
}));

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@/hooks/use-push-notifications", () => ({
  usePushNotifications: () => push,
}));
vi.mock("@ctrl-ui/react/ui/toast", () => ({ toast: { error: vi.fn() } }));

import { toast } from "@ctrl-ui/react/ui/toast";
import { NotificationSettings } from "@/features/account/components/notifications/notification-settings";
import {
  allSent,
  answer,
  answerPart,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";

const { getPreferences, updatePreferences } = api.notifications.preferences;
const { getUserSubscriptions, unsubscribe } = api.notifications.push_queries;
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
  resetConvex();
  answer(getUserSubscriptions, []);
  answerPart(getPreferences, { pushEnabled: false });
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
  ])("says why this browser can’t be added", (state, text) => {
    Object.assign(push, state);
    render(<NotificationSettings audience="team" />);
    expect(screen.getByText(text)).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Add this browser" })
    ).toBeNull();
  });

  it("adds this browser when it is turned on", async () => {
    push.subscribe.mockResolvedValue(true);
    render(<NotificationSettings audience="team" />);
    await userEvent.setup().click(pushSwitch());

    expect(push.subscribe).toHaveBeenCalled();
    expect(sentTo(updatePreferences)).toEqual([{ pushEnabled: true }]);
  });

  it("stays off and says so when no device could be added", async () => {
    push.subscribe.mockResolvedValue(false);
    render(<NotificationSettings audience="team" />);
    await userEvent.setup().click(pushSwitch());

    expect(allSent()).toEqual([]);
    expect(toast.error).toHaveBeenCalled();
  });

  it("keeps this browser on the list when it is turned off for the account", async () => {
    push.isSubscribed = true;
    answerPart(getPreferences, { pushEnabled: true });
    answerPart(getUserSubscriptions, [phone]);
    render(<NotificationSettings audience="team" />);
    await userEvent.setup().click(pushSwitch());

    expect(sentTo(updatePreferences)).toEqual([{ pushEnabled: false }]);
    expect(push.unsubscribe).not.toHaveBeenCalled();
  });

  it("is on for the account although this browser isn’t added", () => {
    answerPart(getPreferences, { pushEnabled: true });
    answerPart(getUserSubscriptions, [phone]);
    render(<NotificationSettings audience="team" />);

    expect(pushSwitch()).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("button", { name: "Add this browser" })
    ).toBeVisible();
    expect(screen.getByRole("list", { name: "Added devices" })).toBeVisible();
  });

  it("removes one device by its name", async () => {
    answerPart(getUserSubscriptions, [phone]);
    render(<NotificationSettings audience="team" />);
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Remove Chrome on Mobile" }));

    expect(sentTo(unsubscribe)).toEqual([{ endpoint: phone.endpoint }]);
  });

  it("asks what to push about only while push is on", () => {
    render(<NotificationSettings audience="team" />);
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
  answerPart(getPreferences, { pushEnabled: true });
  render(<NotificationSettings audience="team" />);
  await userEvent.setup().click(screen.getByRole("switch", { name }));
  expect(sentTo(updatePreferences)).toEqual([patch]);
});

it("asks a customer only about their own ideas", () => {
  answerPart(getPreferences, { pushEnabled: true });
  render(<NotificationSettings audience="customer" />);

  const topics = screen
    .getAllByRole("switch")
    .map((control) => control.getAttribute("id"))
    .flatMap((id) => document.querySelector(`label[for="${id}"]`) ?? [])
    .map(({ textContent }) => textContent);
  expect(topics).toEqual([
    "Push notifications",
    "Stage changes",
    "New comments",
    "Vote milestones",
    "Support replies",
    "An idea shipped",
  ]);
});
