import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useConversationActions } from "@/features/inbox/hooks/use-conversation-actions";
import { inboxRow } from "@/features/inbox/lib/__tests__/inbox.fixtures";
import { groupConversations } from "@/features/inbox/lib/inbox-groups";
import { readInboxLocation } from "@/features/inbox/lib/inbox-location";
import { refuse, resetConvex, sentTo } from "@/testing/fake-convex";

const { showUndoToast, toastError } = vi.hoisted(() => ({
  showUndoToast:
    vi.fn<(options: { message: string; onUndo: () => unknown }) => string>(),
  toastError: vi.fn(),
}));

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@/components/state/undo-toast", () => ({ showUndoToast }));
vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: toastError, success: vi.fn() },
}));

const FIRST = inboxRow("first", {
  lastMessageAt: 20,
  user: { email: "sofia@northwind.com", name: "Sofia Klein" },
});
const SECOND = inboxRow("second", { lastMessageAt: 10 });
const { updateStatus } = api.support.admin;

const setup = (openId = FIRST._id) => {
  const navigation = {
    ...readInboxLocation(new URLSearchParams({ conversation: openId })),
    go: vi.fn(),
    replace: vi.fn(),
  };
  const { result } = renderHook(() =>
    useConversationActions({
      groups: groupConversations([FIRST, SECOND]),
      navigation,
      openId,
    })
  );
  return { actions: result.current, navigation };
};

const showBothPanes = (matches: boolean) =>
  vi.stubGlobal("matchMedia", () => ({ matches }));

beforeEach(() => {
  vi.clearAllMocks();
  resetConvex();
  showBothPanes(true);
});

describe("closing a conversation", () => {
  it("moves on to the next person waiting and offers a way back", async () => {
    const { actions, navigation } = setup();
    await act(() => actions.close(FIRST));

    expect(sentTo(updateStatus)).toEqual([{ id: FIRST._id, status: "closed" }]);
    expect(navigation.replace).toHaveBeenCalledWith({
      conversationId: SECOND._id,
    });
    const undo = showUndoToast.mock.calls[0]?.[0];
    expect(undo?.message).toBe("Conversation with Sofia closed");

    await undo?.onUndo();
    expect(sentTo(updateStatus).at(-1)).toEqual({
      id: FIRST._id,
      status: "open",
    });
    expect(navigation.go).toHaveBeenCalledWith({
      conversationId: FIRST._id,
      view: "active",
    });
  });

  it("leaves you where you are when you close another one", async () => {
    const { actions, navigation } = setup();
    await act(() => actions.close(SECOND));
    expect(navigation.replace).not.toHaveBeenCalled();
  });

  it("goes back to the list on a phone", async () => {
    showBothPanes(false);
    const { actions, navigation } = setup();
    await act(() => actions.close(FIRST));
    expect(navigation.replace).toHaveBeenCalledWith({
      conversationId: null,
      isProfileOpen: false,
    });
  });

  it("comes back to the conversation when it could not be closed", async () => {
    refuse(updateStatus);
    const { actions, navigation } = setup();
    await act(() => actions.close(FIRST));
    expect(toastError).toHaveBeenCalledWith(
      "Couldn't close the conversation. Try again."
    );
    expect(navigation.replace).toHaveBeenLastCalledWith({
      conversationId: FIRST._id,
    });
    expect(showUndoToast).not.toHaveBeenCalled();
  });
});

it("opens a conversation again where it can be answered", async () => {
  const { actions, navigation } = setup();
  await act(() => actions.reopen({ ...SECOND, status: "closed" }));
  expect(navigation.go).toHaveBeenCalledWith({
    conversationId: SECOND._id,
    view: "active",
  });
});
