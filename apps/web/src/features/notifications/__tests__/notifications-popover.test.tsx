import { Button } from "@ctrl-ui/react/ui/button";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getFunctionName } from "convex/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotificationsPopover } from "@/features/notifications/notifications-popover";

const notificationState = vi.hoisted(() => ({
  dismissPrompt: vi.fn<() => Promise<void>>(),
  hasInvitation: false,
  hasUnreadComment: false,
  isLoading: false,
  isNotificationsLoading: false,
  isSubscribed: false,
  isSupported: true,
  markAllAsRead: vi.fn<() => Promise<null>>(),
  markAsRead: vi.fn<(args: { notificationId: string }) => Promise<null>>(),
  permissionState: "default",
  preferencesLoaded: true,
  pushEnabled: false,
  pushPromptDismissed: false,
  subscribe: vi.fn<() => Promise<boolean>>(),
  updatePreferences:
    vi.fn<(preferences: { pushEnabled: boolean }) => Promise<void>>(),
}));

vi.mock("convex/react", () => {
  const listedNotifications = () => [
    ...(notificationState.hasInvitation
      ? [
          {
            _id: "invitation1",
            createdAt: Date.now(),
            href: "/invite/join-acme",
            isRead: false,
            kind: "invitation",
            message: "Join Acme as a member",
            title: "Acme invitation",
            type: "invitation",
          },
        ]
      : []),
    ...(notificationState.hasUnreadComment
      ? [
          {
            _id: "notification1",
            createdAt: Date.now(),
            href: "/acme/feedback/feedback1",
            isRead: false,
            kind: "notification",
            message: "Dark mode",
            title: "New comment on your feedback",
            type: "new_comment",
          },
        ]
      : []),
  ];
  const mutations: Record<string, unknown> = {
    "notifications/preferences:dismissPushPrompt":
      notificationState.dismissPrompt,
    "notifications/queries:markAllAsRead": notificationState.markAllAsRead,
    "notifications/queries:markAsRead": notificationState.markAsRead,
  };
  return {
    useMutation: (mutation: Parameters<typeof getFunctionName>[0]) =>
      mutations[getFunctionName(mutation)] ??
      notificationState.updatePreferences,
    useQuery: (query: Parameters<typeof getFunctionName>[0]) => {
      switch (getFunctionName(query)) {
        case "notifications/queries:list":
          return notificationState.isNotificationsLoading
            ? undefined
            : listedNotifications();
        case "notifications/queries:getUnreadCount":
          return notificationState.isNotificationsLoading
            ? undefined
            : listedNotifications().length;
        case "notifications/preferences:getPreferences":
          return notificationState.preferencesLoaded
            ? notificationState
            : undefined;
        default:
          throw new Error(`Unexpected query: ${getFunctionName(query)}`);
      }
    },
  };
});
vi.mock("@/hooks/use-push-notifications", () => ({
  usePushNotifications: () => notificationState,
}));
vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    onClick,
    onNavigate,
    ...props
  }: React.ComponentProps<"a"> & { onNavigate?: () => void }) => (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
        onNavigate?.();
      }}
    >
      {children}
    </a>
  ),
}));

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(notificationState, {
    hasInvitation: false,
    hasUnreadComment: false,
    isLoading: false,
    isNotificationsLoading: false,
    isSubscribed: false,
    isSupported: true,
    permissionState: "default",
    preferencesLoaded: true,
    pushEnabled: false,
    pushPromptDismissed: false,
  });
  notificationState.subscribe.mockResolvedValue(true);
  notificationState.updatePreferences.mockResolvedValue();
  notificationState.dismissPrompt.mockResolvedValue();
  notificationState.markAsRead.mockResolvedValue(null);
  notificationState.markAllAsRead.mockResolvedValue(null);
});

const onLeave = vi.fn();

async function openNotifications() {
  const user = userEvent.setup();
  render(
    <NotificationsPopover
      onLeave={onLeave}
      side="right"
      trigger={<Button>Notifications</Button>}
    />
  );
  await user.click(screen.getByRole("button", { name: "Notifications" }));
  const popover = await screen.findByRole("dialog", { name: "Notifications" });
  return { popover, user };
}

describe("Notifications popover", () => {
  it("marks a notification read when it is opened and closes the inbox", async () => {
    notificationState.hasUnreadComment = true;
    const { popover, user } = await openNotifications();
    await user.click(
      within(popover).getByRole("link", {
        name: /New comment on your feedback/,
      })
    );
    expect(notificationState.markAsRead).toHaveBeenCalledWith({
      notificationId: "notification1",
    });
    expect(onLeave).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Notifications" })).toBeNull()
    );
  });

  it("gives the focus back to its button when Escape closes it", async () => {
    const { user } = await openNotifications();
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Notifications" })
      ).toHaveFocus()
    );
    expect(onLeave).not.toHaveBeenCalled();
  });

  it("does not offer mark all as read when only invitations wait", async () => {
    notificationState.hasInvitation = true;
    const { popover } = await openNotifications();
    expect(
      within(popover).queryByRole("button", { name: "Mark all as read" })
    ).toBeNull();
  });

  it("marks every notification read from the header", async () => {
    notificationState.hasUnreadComment = true;
    const { popover, user } = await openNotifications();
    await user.click(
      within(popover).getByRole("button", { name: "Mark all as read" })
    );
    expect(notificationState.markAllAsRead).toHaveBeenCalledWith({});
  });

  it("offers browser notifications beside the inbox and links directly to its settings", async () => {
    const { popover } = await openNotifications();
    expect(within(popover).getByText("No notifications yet")).toBeVisible();
    expect(
      within(popover).getByRole("button", { name: "Turn on" })
    ).toBeVisible();
    expect(
      within(popover).getByRole("link", { name: "Notification settings" })
    ).toHaveAttribute("href", "/dashboard/account?tab=notifications");
  });

  it("enables push notifications and persists the preference", async () => {
    const { popover, user } = await openNotifications();
    await user.click(within(popover).getByRole("button", { name: "Turn on" }));
    expect(notificationState.subscribe).toHaveBeenCalledOnce();
    expect(notificationState.updatePreferences).toHaveBeenCalledWith({
      pushEnabled: true,
    });
    expect(
      within(popover).queryByRole("button", { name: "Turn on" })
    ).toBeNull();
  });

  it("keeps a preference save failure visible after the browser subscribes", async () => {
    notificationState.subscribe.mockImplementation(async () => {
      notificationState.isSubscribed = true;
      return true;
    });
    notificationState.updatePreferences.mockRejectedValue(new Error("Offline"));
    const { popover, user } = await openNotifications();
    await user.click(within(popover).getByRole("button", { name: "Turn on" }));
    expect(within(popover).getByRole("alert")).toHaveTextContent(/try again/i);
    expect(
      within(popover).getByRole("button", { name: "Turn on" })
    ).toBeEnabled();
  });

  it("distinguishes a loading inbox from an empty inbox", async () => {
    notificationState.isNotificationsLoading = true;
    const { popover } = await openNotifications();
    expect(within(popover).getByRole("status")).toHaveTextContent(
      "Loading notifications"
    );
    expect(within(popover).queryByText("No notifications yet")).toBeNull();
    expect(within(popover).queryByText("You’re all caught up")).toBeNull();
  });

  it("keeps invitations actionable in a populated inbox", async () => {
    notificationState.hasInvitation = true;
    const { popover } = await openNotifications();
    expect(
      within(popover).getByRole("link", { name: /Acme invitation/ })
    ).toHaveAttribute("href", "/invite/join-acme");
    expect(within(popover).queryByText("No notifications yet")).toBeNull();
  });

  it("keeps a failed enable actionable without saving a false success", async () => {
    notificationState.subscribe.mockResolvedValue(false);
    const { popover, user } = await openNotifications();
    await user.click(within(popover).getByRole("button", { name: "Turn on" }));
    expect(within(popover).getByRole("alert")).toHaveTextContent(
      /browser settings/i
    );
    expect(notificationState.updatePreferences).not.toHaveBeenCalled();
    expect(
      within(popover).getByRole("button", { name: "Turn on" })
    ).toBeEnabled();
  });

  it("restores the prompt when dismissal fails", async () => {
    notificationState.dismissPrompt.mockRejectedValue(new Error("Offline"));
    const { popover, user } = await openNotifications();
    await user.click(
      within(popover).getByRole("button", {
        name: "Dismiss notification prompt",
      })
    );
    expect(within(popover).getByRole("alert")).toHaveTextContent(/try again/i);
    expect(
      within(popover).getByRole("button", { name: "Turn on" })
    ).toBeEnabled();
  });

  it.each([
    { isSubscribed: true },
    { pushPromptDismissed: true },
    { pushEnabled: true },
    { isSupported: false },
    { permissionState: "denied" },
    { preferencesLoaded: false },
    { isLoading: true },
  ])(
    "keeps settings available without an enable prompt for %j",
    async (state) => {
      Object.assign(notificationState, state);
      const { popover } = await openNotifications();
      expect(
        within(popover).queryByRole("button", { name: "Turn on" })
      ).toBeNull();
      expect(
        within(popover).getByRole("link", { name: "Notification settings" })
      ).toBeVisible();
    }
  );
});
