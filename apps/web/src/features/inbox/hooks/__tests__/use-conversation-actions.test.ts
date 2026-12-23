import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useConversationActions } from "@/features/inbox/hooks/use-conversation-actions";
import { useInboxLocation } from "@/features/inbox/hooks/use-inbox-location";
import { inboxRow } from "@/features/inbox/lib/__tests__/inbox.fixtures";
import { groupConversations } from "@/features/inbox/lib/inbox-groups";
import { announceDeparture } from "@/lib/departure";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";
import { currentAddress, router, visit } from "@/testing/fake-navigation";

const { showUndoToast, toastError } = vi.hoisted(() => ({
  showUndoToast:
    vi.fn<(options: { message: string; onUndo: () => unknown }) => string>(),
  toastError: vi.fn(),
}));

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/components/state/undo-toast", () => ({ showUndoToast }));
vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: toastError, success: vi.fn() },
}));

const INBOX = "/dashboard/acme/inbox";
const FIRST = inboxRow("first", {
  lastMessageAt: 20,
  user: { email: "sofia@northwind.com", name: "Sofia Klein" },
});
const SECOND = inboxRow("second", { lastMessageAt: 10 });
const THIRD = inboxRow("third", { lastMessageAt: 5 });
const { updateStatus } = api.support.admin;
const { markUnread } = api.support.inbox.read_state;

const addressOf = ({ _id }: { _id: string }) => `${INBOX}?conversation=${_id}`;

/** The actions of the page while the first conversation is open. */
const setup = () => {
  visit(addressOf(FIRST));
  const { result } = renderHook(() => {
    const navigation = useInboxLocation();
    const groups = groupConversations([FIRST, SECOND, THIRD]);
    return {
      actions: useConversationActions({ groups, navigation }),
      navigation,
    };
  });
  return result.current;
};

const undoClosing = async () => {
  await showUndoToast.mock.calls.at(-1)?.[0].onUndo();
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
    const { actions } = setup();
    await act(() => actions.close(FIRST));

    expect(sentTo(updateStatus)).toEqual([{ id: FIRST._id, status: "closed" }]);
    expect(currentAddress()).toBe(addressOf(SECOND));
    expect(showUndoToast).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Conversation with Sofia closed" })
    );

    await act(undoClosing);
    expect(sentTo(updateStatus).at(-1)).toEqual({
      id: FIRST._id,
      status: "open",
    });
    expect(currentAddress()).toBe(addressOf(FIRST));
  });

  it("leaves you where you are when you close another one", async () => {
    const { actions } = setup();
    await act(() => actions.close(SECOND));
    expect(currentAddress()).toBe(addressOf(FIRST));
  });

  it("goes back to the list on a phone", async () => {
    showBothPanes(false);
    const { actions } = setup();
    await act(() => actions.close(FIRST));
    expect(currentAddress()).toBe(INBOX);
  });

  it("comes back to the conversation when it could not be closed", async () => {
    refuse(updateStatus);
    const { actions } = setup();
    await act(() => actions.close(FIRST));
    expect(toastError).toHaveBeenCalledWith(
      "Couldn’t close the conversation. Try again."
    );
    expect(currentAddress()).toBe(addressOf(FIRST));
    expect(showUndoToast).not.toHaveBeenCalled();
  });
});

describe("somebody who opened another conversation meanwhile", () => {
  /** Runs an action, goes elsewhere while it waits, and then it is stored. */
  const moveDuring = async (
    action: () => Promise<unknown>,
    { isRefused = false, to = addressOf(THIRD) } = {}
  ) => {
    let settle = () => {};
    const status = new Promise<typeof FIRST._id>((resolve, reject) => {
      settle = () =>
        isRefused ? reject(new Error("offline")) : resolve(FIRST._id);
    });
    answer(updateStatus, () => status);
    await act(async () => {
      const done = action();
      visit(to);
      settle();
      await done;
    });
  };

  it("stays there when the one they left is closed after its file is sent", async () => {
    const { actions } = setup();
    visit(addressOf(THIRD));
    await act(() => actions.close(FIRST));
    expect(sentTo(updateStatus)).toEqual([{ id: FIRST._id, status: "closed" }]);
    expect(currentAddress()).toBe(addressOf(THIRD));
    await act(undoClosing);
    expect(currentAddress()).toBe(addressOf(THIRD));
  });

  it("stays there when it is closed on a phone", async () => {
    showBothPanes(false);
    const { actions } = setup();
    await moveDuring(() => actions.close(FIRST));
    expect(currentAddress()).toBe(addressOf(THIRD));
  });

  it("stays there when it could not be closed", async () => {
    const { actions } = setup();
    await moveDuring(() => actions.close(FIRST), { isRefused: true });
    expect(toastError).toHaveBeenCalled();
    expect(currentAddress()).toBe(addressOf(THIRD));
  });

  it("stays there while the undo is saved", async () => {
    const { actions } = setup();
    await act(() => actions.close(FIRST));
    await moveDuring(undoClosing);
    expect(currentAddress()).toBe(addressOf(THIRD));
  });

  it("stays there when a closed one is open again", async () => {
    const { actions } = setup();
    await moveDuring(() => actions.reopen({ ...FIRST, status: "closed" }));
    expect(currentAddress()).toBe(addressOf(THIRD));
  });

  it("stays on the page they went to", async () => {
    const { actions } = setup();
    await moveDuring(() => actions.reopen({ ...FIRST, status: "closed" }), {
      to: "/dashboard/acme/roadmap",
    });
    expect(currentAddress()).toBe("/dashboard/acme/roadmap");
  });

  it("still gets there when its page is loading while the old one closes", async () => {
    const { actions } = setup();
    announceDeparture(addressOf(THIRD));
    await act(() => actions.close(FIRST));
    expect(sentTo(updateStatus)).toEqual([{ id: FIRST._id, status: "closed" }]);
    expect(currentAddress()).toBe(addressOf(FIRST));
  });

  it("still gets there when its page is loading while one is reopened", async () => {
    const { actions } = setup();
    answer(updateStatus, () => {
      announceDeparture(addressOf(THIRD));
      return FIRST._id;
    });
    await act(() => actions.reopen({ ...SECOND, status: "closed" }));
    expect(currentAddress()).toBe(addressOf(FIRST));
  });

  it("keeps the filters of another page when they undo it from there", async () => {
    const { actions } = setup();
    await act(() => actions.close(FIRST));
    const requests = "/dashboard/acme/feedback?stage=planned&new=1";
    visit(requests);
    await act(undoClosing);
    expect(sentTo(updateStatus).at(-1)).toEqual({
      id: FIRST._id,
      status: "open",
    });
    expect(currentAddress()).toBe(requests);
  });

  it("stays there when the one they left is unread on a phone", async () => {
    showBothPanes(false);
    const { actions } = setup();
    visit(addressOf(THIRD));
    await act(() => actions.markUnread(FIRST._id));
    expect(sentTo(markUnread)).toHaveLength(1);
    expect(currentAddress()).toBe(addressOf(THIRD));
  });
});

it("moves on from a conversation they went back to in the list", async () => {
  const { actions, navigation } = setup();
  act(() => router.push(addressOf(SECOND)));
  act(() => navigation.go({ conversationId: FIRST._id }));
  await act(() => actions.close(FIRST));
  expect(currentAddress()).toBe(addressOf(SECOND));
});

it("opens a conversation again where it can be answered", async () => {
  const { actions } = setup();
  await act(() => actions.reopen({ ...SECOND, status: "closed" }));
  expect(currentAddress()).toBe(addressOf(SECOND));
});

it("goes back to the list on a phone when the open one is unread again", async () => {
  showBothPanes(false);
  const { actions } = setup();
  await act(() => actions.markUnread(FIRST._id));
  expect(currentAddress()).toBe(INBOX);
});
