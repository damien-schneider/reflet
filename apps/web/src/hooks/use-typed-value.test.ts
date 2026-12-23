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
    settle: () => act(() => field.result.current.settle()),
    text: () => field.result.current.text,
    type: (next: string) => act(() => field.result.current.type(next)),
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

  it("ignores an answer that is late, whatever it says", () => {
    const { answer, text, type } = openField("");
    type("d");
    answer("d");
    type("da");
    answer("");
    expect(text()).toBe("da");
    answer("d");
    expect(text()).toBe("da");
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

  it("shows what the owner made of the text once somebody leaves", () => {
    const { answer, settle, text, type } = openField("");
    type("dark ");
    answer("dark");
    expect(text()).toBe("dark ");
    settle();
    expect(text()).toBe("dark");
    answer("");
    expect(text()).toBe("");
  });
});
