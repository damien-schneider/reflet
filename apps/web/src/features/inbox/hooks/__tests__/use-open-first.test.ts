import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import type { InboxList } from "@/features/inbox/hooks/use-inbox-list";
import { useInboxLocation } from "@/features/inbox/hooks/use-inbox-location";
import { useOpenFirst } from "@/features/inbox/hooks/use-open-first";
import { inboxRow } from "@/features/inbox/lib/__tests__/inbox.fixtures";
import { groupConversations } from "@/features/inbox/lib/inbox-groups";
import { announceDeparture } from "@/lib/departure";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const INBOX = "/dashboard/acme/inbox";
const EMPTY: InboxList = {
  everyone: [],
  isCut: false,
  groups: undefined,
  isLinkBroken: false,
  isNew: false,
  openId: null,
};

/** Comes to the inbox, and hands back the moment its list is there. */
const comeToInbox = () => {
  const { rerender } = renderHook(
    ({ groups }: Pick<InboxList, "groups">) =>
      useOpenFirst({
        isSearching: false,
        list: { ...EMPTY, groups },
        navigation: useInboxLocation(),
      }),
    { initialProps: { groups: EMPTY.groups } }
  );
  return () =>
    act(() => rerender({ groups: groupConversations([inboxRow("first")]) }));
};

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  visit(INBOX);
});

it("opens whoever waits at the top", () => {
  const load = comeToInbox();
  load();
  expect(currentAddress()).toBe(`${INBOX}?conversation=first`);
});

it("does not hold back somebody who chose another page meanwhile", () => {
  const load = comeToInbox();
  announceDeparture(`${INBOX}?conversation=nina`);
  load();
  expect(currentAddress()).toBe(INBOX);
});
