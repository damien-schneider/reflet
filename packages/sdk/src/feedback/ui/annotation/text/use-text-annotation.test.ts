import { expect, it } from "vitest";
import { writtenAnnotation } from "./use-text-annotation";

it("boxes the text around its longest line and all its lines", () => {
  const context = {
    font: "",
    measureText: (text: string) => ({ width: text.length * 10 }),
  };
  const annotation = {
    color: "#ef4444",
    end: { x: 5, y: 5 },
    id: "note",
    start: { x: 5, y: 5 },
    tool: "text" as const,
  };

  const written = writtenAnnotation(
    context,
    { annotation, fontSize: 20 },
    "Too\nnarrow"
  );

  expect(written).toEqual({
    ...annotation,
    end: { x: 65, y: 61 },
    text: "Too\nnarrow",
  });
  expect(context.font).toContain("20px");
});
