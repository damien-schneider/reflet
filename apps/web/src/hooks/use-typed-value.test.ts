import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useTypedValue } from "@/hooks/use-typed-value";

const openField = (value: string) => {
  const onValueChange = vi.fn();
  const field = renderHook(
    (props: { value: string }) => useTypedValue(props.value, onValueChange),
    { initialProps: { value } }
  );
  return {
    answer: (next: string) => field.rerender({ value: next }),
    onValueChange,
    text: () => field.result.current[0],
    type: (next: string) => act(() => field.result.current[1](next)),
  };
};

describe("useTypedValue", () => {
  it("shows what was typed before the owner answers", () => {
    const { answer, onValueChange, text, type } = openField("");
    type("w");
    type("wi");
    type("wid");
    expect(text()).toBe("wid");
    expect(onValueChange.mock.calls).toEqual([["w"], ["wi"], ["wid"]]);
    answer("w");
    expect(text()).toBe("wid");
    answer("wid");
    expect(text()).toBe("wid");
  });

  it("follows a change from elsewhere", () => {
    const { answer, text, type } = openField("dark");
    expect(text()).toBe("dark");
    answer("export");
    expect(text()).toBe("export");
    type("export c");
    answer("export c");
    answer("");
    expect(text()).toBe("");
  });

  it("lets go of answers that never came", () => {
    const { answer, text, type } = openField("");
    type("a");
    type("");
    type("a");
    answer("a");
    answer("");
    expect(text()).toBe("");
  });
});
