export interface Ripple {
  alpha: number;
  radius: number;
}

export const ASKER_RING_RADIUS = 31;
/** How far a question carries before it fades. */
export const RIPPLE_REACH = 330;
const RIPPLE_PERIOD_MS = 2400;
const RIPPLE_LIFE_MS = 4800;
const FADE_LENGTH = 88;
const START_ALPHA = 0.42;
const BIRTH_SHARE = 0.08;

const SWELL_BAND = 14;
const SWELL_NEAR = 0.15;

/** A calm frame: the two rings of the drawing, for a page that stands still. */
export const STILL_RIPPLES: readonly Ripple[] = [
  { alpha: 0.13, radius: 135 },
  { alpha: 0.04, radius: 239 },
];

function rippleAlpha(radius: number) {
  return START_ALPHA * Math.exp(-(radius - ASKER_RING_RADIUS) / FADE_LENGTH);
}

export function ripplesAt(elapsed: number): Ripple[] {
  const ripples: Ripple[] = [];
  const age = elapsed % RIPPLE_PERIOD_MS;
  for (let life = age; life < RIPPLE_LIFE_MS; life += RIPPLE_PERIOD_MS) {
    const progress = life / RIPPLE_LIFE_MS;
    const radius =
      ASKER_RING_RADIUS + (RIPPLE_REACH - ASKER_RING_RADIUS) * progress;
    ripples.push({
      alpha: rippleAlpha(radius) * Math.min(1, progress / BIRTH_SHARE),
      radius,
    });
  }
  return ripples;
}

/** How much somebody lifts their head as the question passes them. */
export function swellAt(distance: number, ripples: readonly Ripple[]) {
  let swell = 0;
  for (const ripple of ripples) {
    const gap = (distance - ripple.radius) / SWELL_BAND;
    if (Math.abs(gap) < 3) {
      const strength = Math.exp(-(ripple.radius - 135) / 95);
      swell += SWELL_NEAR * Math.min(1, strength) * Math.exp(-gap * gap);
    }
  }
  return swell;
}

const NEWS_MS = 1100;
const NEWS_REACH = 900;

/** The single wave that carries a release to everybody who asked. */
export function newsWaveAt(age: number): Ripple | null {
  if (age < 0 || age > NEWS_MS) {
    return null;
  }
  const progress = 1 - (1 - age / NEWS_MS) ** 2;
  return {
    alpha: 0.7 * (1 - progress),
    radius: ASKER_RING_RADIUS + (NEWS_REACH - ASKER_RING_RADIUS) * progress,
  };
}
