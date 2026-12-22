import {
  PERSON_MARK,
  PERSON_MARK_EXTENT,
} from "@/components/brand/person-mark-geometry";
import type { NeutralTone } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import type { Body } from "@/features/homepage/components/hero/crowd/crowd-motion";
import { pulseScale } from "@/features/homepage/components/hero/crowd/crowd-motion";
import type {
  Box,
  Point,
} from "@/features/homepage/components/hero/crowd/crowd-zones";
import { isInside } from "@/features/homepage/components/hero/crowd/crowd-zones";
import type { Ripple } from "@/features/homepage/components/hero/crowd/paint/crowd-ripples";
import { swellAt } from "@/features/homepage/components/hero/crowd/paint/crowd-ripples";

const PALETTE_TOKENS = {
  dark: "--title",
  head: "--title",
  light: "--free",
  mid: "--faint",
  olive: "--olive",
} as const;

export type Palette = Record<keyof typeof PALETTE_TOKENS, string>;

export function readPalette(element: Element): Palette {
  const style = getComputedStyle(element);
  const read = (token: string) => style.getPropertyValue(token).trim();
  return {
    dark: read(PALETTE_TOKENS.dark),
    head: read(PALETTE_TOKENS.head),
    light: read(PALETTE_TOKENS.light),
    mid: read(PALETTE_TOKENS.mid),
    olive: read(PALETTE_TOKENS.olive),
  };
}

const FULL_CIRCLE = Math.PI * 2;

interface Mark {
  facing: number;
  /** Head radius in pixels. */
  radius: number;
  x: number;
  y: number;
}

/** Adds the shoulders as a closed shape, so any size keeps its proportions. */
export function addShoulders(path: Path2D, { facing, radius, x, y }: Mark) {
  const back = facing + Math.PI;
  const start = back - PERSON_MARK.shoulderHalfSweep;
  const end = back + PERSON_MARK.shoulderHalfSweep;
  const middle = PERSON_MARK.shoulderRadius * radius;
  const half = (PERSON_MARK.shoulderWidth / 2) * radius;
  path.moveTo(
    x + (middle + half) * Math.cos(start),
    y + (middle + half) * Math.sin(start)
  );
  path.arc(x, y, middle + half, start, end);
  path.arc(
    x + middle * Math.cos(end),
    y + middle * Math.sin(end),
    half,
    end,
    end + Math.PI
  );
  path.arc(x, y, middle - half, end, start, true);
  path.arc(
    x + middle * Math.cos(start),
    y + middle * Math.sin(start),
    half,
    start + Math.PI,
    start + FULL_CIRCLE
  );
}

export function addHead(path: Path2D, { facing, radius, x, y }: Mark) {
  const offset = PERSON_MARK.headOffset * radius;
  const centerX = x + offset * Math.cos(facing);
  const centerY = y + offset * Math.sin(facing);
  path.moveTo(centerX + radius, centerY);
  path.arc(centerX, centerY, radius, 0, FULL_CIRCLE);
}

export interface CrowdFrame {
  asker: Point;
  bodies: readonly Body[];
  headRadius: number;
  /** Strength of the neutral shoulders, lower when others should stand out. */
  quiet: number;
  /** The only part that changed, or null to paint everything. */
  region: Box | null;
  ripples: readonly Ripple[];
  wave: Ripple | null;
}

interface PaintTarget {
  context: CanvasRenderingContext2D;
  height: number;
  palette: Palette;
  ratio: number;
  width: number;
}

type Shoulders = NeutralTone | "olive";

function collectPaths({ bodies, headRadius, region, ripples }: CrowdFrame) {
  const shoulders: Record<Shoulders, Path2D> = {
    dark: new Path2D(),
    light: new Path2D(),
    mid: new Path2D(),
    olive: new Path2D(),
  };
  const heads = new Path2D();
  const margin = headRadius * PERSON_MARK_EXTENT * 1.4;
  for (const { person, pose, pulse } of bodies) {
    if (pose.presence < 0.02 || (region && !isInside(region, person, margin))) {
      continue;
    }
    const swell =
      (1 + swellAt(person.distance, ripples)) *
      (pulse > 0 ? pulseScale(pulse) : 1);
    const mark: Mark = {
      facing: pose.facing,
      radius: headRadius * person.size * pose.presence * swell,
      x: person.x + Math.cos(person.bearing) * pose.step,
      y: person.y + Math.sin(person.bearing) * pose.step,
    };
    addShoulders(shoulders[pose.isTakingPart ? "olive" : person.tone], mark);
    addHead(heads, mark);
  }
  return { heads, shoulders };
}

function strokeRing(
  context: CanvasRenderingContext2D,
  center: Point,
  { alpha, color, radius, width }: Ripple & { color: string; width: number }
) {
  context.globalAlpha = alpha;
  context.strokeStyle = color;
  context.lineWidth = width;
  context.beginPath();
  context.arc(center.x, center.y, radius, 0, FULL_CIRCLE);
  context.stroke();
}

export function paintCrowd(target: PaintTarget, frame: CrowdFrame) {
  const { context, height, palette, ratio, width } = target;
  const area = frame.region ?? { height, left: 0, top: 0, width };
  context.save();
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (frame.region) {
    context.beginPath();
    context.rect(area.left, area.top, area.width, area.height);
    context.clip();
  }
  context.clearRect(area.left, area.top, area.width, area.height);

  for (const ripple of frame.ripples) {
    strokeRing(context, frame.asker, {
      ...ripple,
      color: palette.head,
      width: 1,
    });
  }
  const { heads, shoulders } = collectPaths(frame);
  for (const tone of ["light", "mid", "dark"] as const) {
    context.globalAlpha = frame.quiet;
    context.fillStyle = palette[tone];
    context.fill(shoulders[tone]);
  }
  context.globalAlpha = 1;
  context.fillStyle = palette.olive;
  context.fill(shoulders.olive);
  context.fillStyle = palette.head;
  context.fill(heads);
  if (frame.wave) {
    strokeRing(context, frame.asker, {
      ...frame.wave,
      color: palette.olive,
      width: 2,
    });
  }
  context.restore();
}
