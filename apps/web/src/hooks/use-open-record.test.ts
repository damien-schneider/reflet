import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useOpenRecord } from "@/hooks/use-open-record";

const alpha = { _id: "alpha", name: "Alpha" };
const beta = { _id: "beta", name: "Beta" };

const openedOn = (items: (typeof alpha)[], item: typeof alpha) => {
  const hook = renderHook(({ list }) => useOpenRecord(list), {
    initialProps: { list: items },
  });
  act(() => hook.result.current.open(item));
  return hook;
};

describe("the record a dialog changes", () => {
  it("is nothing until one is opened", () => {
    const { result } = renderHook(() => useOpenRecord([alpha]));
    expect(result.current).toMatchObject({ isOpen: false, record: null });
  });

  it("follows what a teammate saves", () => {
    const { rerender, result } = openedOn([alpha, beta], alpha);
    rerender({ list: [beta, { ...alpha, name: "Renamed" }] });
    expect(result.current.isOpen).toBe(true);
    expect(result.current.record?.name).toBe("Renamed");
  });

  it("stays as it was last seen once a teammate deletes it", () => {
    const { rerender, result } = openedOn([alpha, beta], alpha);
    rerender({ list: [{ ...alpha, name: "Renamed" }, beta] });
    rerender({ list: [beta] });
    expect(result.current.isOpen).toBe(true);
    expect(result.current.record?.name).toBe("Renamed");
  });

  it("keeps its name while the dialog closes", () => {
    const { result } = openedOn([alpha], alpha);
    act(() => result.current.onOpenChange(false));
    expect(result.current).toMatchObject({ isOpen: false, record: alpha });
  });
});
