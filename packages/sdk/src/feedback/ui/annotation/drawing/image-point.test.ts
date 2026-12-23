import { expect, it, vi } from "vitest";
import { toImagePoint } from "./image-point";

it("maps the pointer to image pixels and keeps it inside the image", () => {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 800;
  vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(
    new DOMRect(100, 50, 600, 400)
  );

  expect(toImagePoint(canvas, 400, 250)).toEqual({ x: 600, y: 400 });
  expect(toImagePoint(canvas, 0, 0)).toEqual({ x: 0, y: 0 });
  expect(toImagePoint(canvas, 2000, 2000)).toEqual({ x: 1200, y: 800 });
});
