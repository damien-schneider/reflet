import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useInboxNavigation } from "@/features/inbox/hooks/use-inbox-navigation";

const OPEN_ROWS = [{ _id: "open_1" }, { _id: "open_2" }];

it("switches to every conversation when a link points at one the open view hides", () => {
  const { result } = renderHook(() => useInboxNavigation("resolved_1"));

  act(() => result.current.followLink(OPEN_ROWS));

  expect(result.current.view).toBe("all");
  expect(result.current.chosenId).toBe("resolved_1");
});

it("keeps the open view when the linked conversation is in it", () => {
  const { result } = renderHook(() => useInboxNavigation("open_2"));

  act(() => result.current.followLink(OPEN_ROWS));

  expect(result.current.view).toBe("open");
  expect(result.current.chosenId).toBe("open_2");
});

it("leaves the view alone once the link has been followed", () => {
  const { result } = renderHook(() => useInboxNavigation("open_2"));
  act(() => result.current.followLink(OPEN_ROWS));
  act(() => result.current.setView("closed"));

  act(() => result.current.followLink([]));

  expect(result.current.view).toBe("closed");
});

it("follows a new link and clears the search that could hide it", () => {
  const { rerender, result } = renderHook(
    ({ linkedId }: { linkedId: string | null }) => useInboxNavigation(linkedId),
    { initialProps: { linkedId: null } }
  );
  act(() => result.current.setSearchQuery("refund"));

  rerender({ linkedId: "resolved_1" });
  act(() => result.current.followLink(OPEN_ROWS));

  expect(result.current.searchQuery).toBe("");
  expect(result.current.chosenId).toBe("resolved_1");
  expect(result.current.view).toBe("all");
});
