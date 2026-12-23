import { describe, expect, it } from "vitest";
import type { VisibleViewport } from "../../../feedback/ui/visible-viewport";
import { fitted, resized } from "./sheet-size";

const viewport: VisibleViewport = {
  bottom: 0,
  height: 800,
  left: 0,
  right: 0,
  top: 0,
  width: 1200,
};

describe("resized", () => {
  it("grows away from the side the panel is docked to", () => {
    const from = { height: 400, width: 480 };
    const delta = { dx: -40, dy: 0 };

    expect(
      resized(from, delta, { axis: "width", side: "right", viewport })
    ).toEqual({ height: 400, width: 520 });
    expect(
      resized(from, delta, { axis: "width", side: "left", viewport })
    ).toEqual({ height: 400, width: 440 });
  });

  it("changes only the axis of the handle being dragged", () => {
    const from = { height: 400, width: 480 };
    const delta = { dx: -40, dy: 60 };

    expect(
      resized(from, delta, { axis: "height", side: "right", viewport })
    ).toEqual({ height: 460, width: 480 });
    expect(
      resized(from, delta, { axis: "both", side: "right", viewport })
    ).toEqual({ height: 460, width: 520 });
  });

  it("snaps to full height at the bottom of the window", () => {
    expect(
      resized(
        { height: 700, width: 480 },
        { dx: 0, dy: 100 },
        { axis: "height", side: "right", viewport }
      )
    ).toEqual({ height: null, width: 480 });
  });
});

it("fits the chosen size into a smaller window", () => {
  expect(
    fitted(
      { height: 100, width: 900 },
      { ...viewport, height: 500, width: 600 }
    )
  ).toEqual({ height: 240, width: 576 });
});
