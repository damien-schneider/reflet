import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCrowdSurface } from "@/features/homepage/components/hero/crowd/canvas/crowd-surface";
import type { CrowdFrame } from "@/features/homepage/components/hero/crowd/paint/crowd-painter";
import { paintCrowd } from "@/features/homepage/components/hero/crowd/paint/crowd-painter";

vi.mock(
  "@/features/homepage/components/hero/crowd/paint/crowd-painter",
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    paintCrowd: vi.fn(),
  })
);

const REGION = { height: 10, left: 0, top: 0, width: 10 };
const FRAME: CrowdFrame = {
  asker: { x: 0, y: 0 },
  bodies: [],
  headRadius: 4,
  quiet: 1,
  region: REGION,
  ripples: [],
  wave: null,
};
const SLOW_FRAME_MS = 60;

function createSurface() {
  const canvas = document.createElement("canvas");
  Object.defineProperties(canvas, {
    clientHeight: { value: 300 },
    clientWidth: { value: 400 },
  });
  // jsdom has no canvas, and the painter is replaced: any object will do.
  const context = {} as CanvasRenderingContext2D;
  const surface = createCrowdSurface(canvas, context);
  surface.resize({ height: 300, width: 400 });
  return { canvas, surface };
}

const paintedRegion = () => vi.mocked(paintCrowd).mock.lastCall?.[1].region;

describe("createCrowdSurface", () => {
  beforeEach(() => {
    vi.stubGlobal("devicePixelRatio", 2);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("paints everything once, then only the ripples", () => {
    const { surface } = createSurface();
    surface.paint(FRAME, false);
    expect(paintedRegion()).toBeNull();
    surface.paint(FRAME, false);
    expect(paintedRegion()).toEqual(REGION);
  });

  it("paints everything while somebody moves, or once it is stale", () => {
    const { surface } = createSurface();
    surface.paint(FRAME, false);
    surface.paint(FRAME, true);
    expect(paintedRegion()).toBeNull();
    surface.paint(FRAME, false);
    expect(paintedRegion()).toEqual(REGION);
    surface.invalidate();
    surface.paint(FRAME, false);
    expect(paintedRegion()).toBeNull();
  });

  it("gives up pixels on a slow computer and paints them all again", () => {
    const { canvas, surface } = createSurface();
    expect([canvas.width, canvas.height]).toEqual([800, 600]);
    surface.paint(FRAME, false);
    for (let frame = 0; frame < 30; frame += 1) {
      surface.easeOff(SLOW_FRAME_MS);
    }
    expect([canvas.width, canvas.height]).toEqual([400, 300]);
    surface.paint(FRAME, false);
    expect(paintedRegion()).toBeNull();
    expect(vi.mocked(paintCrowd).mock.lastCall?.[0].ratio).toBe(1);
  });
});
