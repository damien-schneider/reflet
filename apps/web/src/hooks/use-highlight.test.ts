import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useHighlight } from "@/hooks/use-highlight";

describe("the highlighted row of a search", () => {
  it("is the first result until people move", () => {
    const { rerender, result } = renderHook(
      ({ values }) => useHighlight(values),
      { initialProps: { values: ["dark", "night"] } }
    );
    expect(result.current.value).toBe("dark");
    act(() => result.current.onValueChange("night"));
    expect(result.current.value).toBe("night");

    rerender({ values: ["export", "import"] });
    expect(result.current.value).toBe("export");
    rerender({ values: [] });
    expect(result.current.value).toBe("");
  });
});
