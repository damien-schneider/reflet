const STRIP_HEIGHT = 2;
const REST_AMPLITUDE = 5;
const WAVE_LENGTH = 13;
const WAVE_SPEED = 0.0016;
/** Water near the shore barely moves, further out it sways fully. */
const SHORE_CALM = 0.18;
const RIPPLE_REACH = 46;
const RIPPLE_AMPLITUDE = 9;

export interface Ripple {
  strength: number;
  y: number;
}

/** Sideways shift, in pixels, of the reflected line at `depth`. */
export function waterShift(
  { depth, height }: { depth: number; height: number },
  elapsed: number,
  ripple: Ripple
) {
  const distance = Math.min(1, depth / height);
  const sway =
    Math.sin(depth / WAVE_LENGTH + elapsed * WAVE_SPEED) +
    Math.sin(depth / (WAVE_LENGTH * 2.7) - elapsed * WAVE_SPEED * 0.6) * 0.6;
  const rest = sway * REST_AMPLITUDE * (SHORE_CALM + distance);
  if (ripple.strength === 0) {
    return rest;
  }
  const reach = Math.exp(-(((depth - ripple.y) / RIPPLE_REACH) ** 2));
  return (
    rest +
    Math.sin(depth / 5 - elapsed * 0.012) *
      RIPPLE_AMPLITUDE *
      reach *
      ripple.strength
  );
}

interface WaterSurface {
  context: CanvasRenderingContext2D;
  height: number;
  image: HTMLCanvasElement;
  ratio: number;
  width: number;
}

/** Redraws the mirrored words strip by strip, each strip shifted by the water. */
export function drawWater(
  { context, height, image, ratio, width }: WaterSurface,
  elapsed: number,
  ripple: Ripple
) {
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  for (let depth = 0; depth < height; depth += STRIP_HEIGHT) {
    context.drawImage(
      image,
      0,
      depth * ratio,
      image.width,
      STRIP_HEIGHT * ratio,
      waterShift({ depth, height }, elapsed, ripple),
      depth,
      width,
      STRIP_HEIGHT
    );
  }
}
