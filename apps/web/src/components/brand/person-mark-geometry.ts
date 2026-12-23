/**
 * A person seen from above. The head is a dot, the shoulders an arc behind it,
 * so the open side points at whoever is speaking. Every length is a multiple
 * of the head radius: the canvas crowd and the SVG mark share these numbers.
 */
export const PERSON_MARK = {
  headOffset: 0.17,
  headRadius: 1,
  shoulderHalfSweep: (81 * Math.PI) / 180,
  shoulderRadius: 1.93,
  shoulderWidth: 1.214,
} as const;

/** Radius of the circle that contains the whole mark. */
export const PERSON_MARK_EXTENT =
  PERSON_MARK.shoulderRadius + PERSON_MARK.shoulderWidth / 2;

const SWEEP_X =
  Math.sin(PERSON_MARK.shoulderHalfSweep) * PERSON_MARK.shoulderRadius;
const SWEEP_Y =
  Math.cos(PERSON_MARK.shoulderHalfSweep) * PERSON_MARK.shoulderRadius;
/** The shoulders of somebody who looks up, for an SVG stroke. */
export const SHOULDER_PATH = `M${SWEEP_X.toFixed(3)} ${SWEEP_Y.toFixed(3)}A${PERSON_MARK.shoulderRadius} ${PERSON_MARK.shoulderRadius} 0 0 1 ${(-SWEEP_X).toFixed(3)} ${SWEEP_Y.toFixed(3)}`;
