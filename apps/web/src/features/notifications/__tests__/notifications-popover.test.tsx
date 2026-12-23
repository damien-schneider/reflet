import { Button } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotificationsPopover } from "@/features/notifications/notifications-popover";
import {
  allSent,
  answer,
  answerPart,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";

const push = vi.hoisted(() => ({
  isLoading: false,
  isSubscribed: false,
  isSupported: true,
  permissionState: "default",
  subscribe: vi.fn<() => Promise<boolean>>(),
}));

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@/hooks/use-push-notifications", () => ({
  usePushNotifications: () => push,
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

const { dismissPushPrompt, getPreferences, updatePreferences } =
  api.notifications.preferences;
const { list, markAllAsRead, markAsRead } = api.notifications.queries;

const INVITATION = {
  _id: "invitation1",
  createdAt: Date.now(),
  href: "/invite/join-acme",
  isRead: false,
  kind: "invitation",
  message: "Join Acme as a member",
  title: "Acme invitation",
  type: "invitation",
} as const;
const UNREAD_COMMENT = {
  _id: "notification1",
  createdAt: Date.now(),
  href: "/acme/feedback/feedback1",
  isRead: false,
  kind: "notification",
  message: "Dark mode",
  title: "New comment on your request",
  type: "new_comment",
} as const;

beforeEach(() => {
  vi.clearAllMocks();
  resetConvex();
  answer(list, []);
  answerPart(getPreferences, {
    pushEnabled: false,
    pushPromptDismissed: false,
  });
  Object.assign(push, {
    isLoading: false,
    isSubscribed: false,
    isSupported: true,
    permissionState: "default",
  });
  push.subscribe.mockResolvedValue(true);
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
    answerPart(list, [UNREAD_COMMENT]);
    const { popover, user } = await openNotifications();
    await user.click(
      within(popover).getByRole("link", {
        name: /New comment on your request/,
      })
    );
    expect(sentTo(markAsRead)).toEqual([{ notificationId: "notification1" }]);
    expect(onLeave).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Notifications" })).toBeNull()
    );
  });

  it("says which workspace a row is about once there are several", async () => {
    const aboutAcme = { ...UNREAD_COMMENT, organizationName: "Acme" };
    answerPart(list, [aboutAcme]);
    const { popover } = await openNotifications();
    const row = within(popover).getByRole("link", { name: /New comment/ });
    expect(row).not.toHaveTextContent("Acme");
    answerPart(api.organizations.queries.list, [
      { name: "Acme" },
      { name: "Quiet Labs" },
    ]);
    expect(row).toHaveTextContent("Acme");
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
    answerPart(list, [INVITATION]);
    const { popover } = await openNotifications();
    expect(
      within(popover).queryByRole("button", { name: "Mark all as read" })
    ).toBeNull();
  });

  it("marks every notification read from the header", async () => {
    answerPart(list, [UNREAD_COMMENT]);
    const { popover, user } = await openNotifications();
    await user.click(
      within(popover).getByRole("button", { name: "Mark all as read" })
    );
    expect(sentTo(markAllAsRead)).toEqual([{}]);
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
    expect(push.subscribe).toHaveBeenCalledOnce();
    expect(sentTo(updatePreferences)).toEqual([{ pushEnabled: true }]);
    expect(
      within(popover).queryByRole("button", { name: "Turn on" })
    ).toBeNull();
  });

  it("keeps a preference save failure visible after the browser subscribes", async () => {
    push.subscribe.mockImplementation(async () => {
      push.isSubscribed = true;
      return true;
    });
    refuse(updatePreferences);
    const { popover, user } = await openNotifications();
    await user.click(within(popover).getByRole("button", { name: "Turn on" }));
    expect(within(popover).getByRole("alert")).toHaveTextContent(/try again/i);
    expect(
      within(popover).getByRole("button", { name: "Turn on" })
    ).not.toHaveAttribute("aria-disabled", "true");
  });

  it("says so in the panel when the notifications do not load", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    refuse(list);
    const { popover, user } = await openNotifications();
    expect(within(popover).getByRole("alert")).toHaveTextContent(
      "Your notifications didn’t load."
    );
    answer(list, []);
    await user.click(
      within(popover).getByRole("button", { name: "Try again" })
    );
    expect(within(popover).queryByRole("alert")).toBeNull();
  });

  it("distinguishes a loading inbox from an empty inbox", async () => {
    answer(list, undefined);
    const { popover } = await openNotifications();
    expect(within(popover).getByRole("status")).toHaveTextContent(
      "Loading notifications"
    );
    expect(within(popover).queryByText("No notifications yet")).toBeNull();
    expect(within(popover).queryByText("You’re all caught up")).toBeNull();
  });

  it("keeps invitations actionable in a populated inbox", async () => {
    answerPart(list, [INVITATION]);
    const { popover } = await openNotifications();
    expect(
      within(popover).getByRole("link", { name: /Acme invitation/ })
    ).toHaveAttribute("href", "/invite/join-acme");
    expect(within(popover).queryByText("No notifications yet")).toBeNull();
  });

  it("keeps a failed enable actionable without saving a false success", async () => {
    push.subscribe.mockResolvedValue(false);
    const { popover, user } = await openNotifications();
    await user.click(within(popover).getByRole("button", { name: "Turn on" }));
    expect(within(popover).getByRole("alert")).toHaveTextContent(
      /browser settings/i
    );
    expect(allSent()).toEqual([]);
    expect(
      within(popover).getByRole("button", { name: "Turn on" })
    ).not.toHaveAttribute("aria-disabled", "true");
  });

  it("restores the prompt when dismissal fails", async () => {
    refuse(dismissPushPrompt);
    const { popover, user } = await openNotifications();
    await user.click(
      within(popover).getByRole("button", {
        name: "Dismiss notification prompt",
      })
    );
    expect(within(popover).getByRole("alert")).toHaveTextContent(/try again/i);
    expect(
      within(popover).getByRole("button", { name: "Turn on" })
    ).not.toHaveAttribute("aria-disabled", "true");
  });

  const expectNoPrompt = async () => {
    const { popover } = await openNotifications();
    expect(
      within(popover).queryByRole("button", { name: "Turn on" })
    ).toBeNull();
    expect(
      within(popover).getByRole("link", { name: "Notification settings" })
    ).toBeVisible();
  };

  it.each([
    { isSubscribed: true },
    { isSupported: false },
    { permissionState: "denied" },
    { isLoading: true },
  ])(
    "keeps settings available without an enable prompt in a browser with %j",
    async (browser) => {
      Object.assign(push, browser);
      await expectNoPrompt();
    }
  );

  it.each([{ pushPromptDismissed: true }, { pushEnabled: true }, undefined])(
    "keeps settings available without an enable prompt for the preferences %j",
    async (preferences) => {
      answerPart(getPreferences, preferences);
      await expectNoPrompt();
    }
  );
});
