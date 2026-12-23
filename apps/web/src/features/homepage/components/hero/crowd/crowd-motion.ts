import type {
  Cue,
  Pose,
} from "@/features/homepage/components/hero/crowd/crowd-choreography";
import type { Person } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import type { Point } from "@/features/homepage/components/hero/crowd/crowd-zones";

const FULL_TURN = Math.PI * 2;
const TURN_MS = 130;
const STEP_MS = 150;
const APPEAR_MS = 80;
const PULSE_MS = 460;
const PULSE_HEIGHT = 0.3;
const SETTLED_ANGLE = 0.004;
const SETTLED_LENGTH = 0.01;
/** People this close to the pointer look at it, the closest the most. */
const GLANCE_REACH = 104;
const GLANCE_SHARE = 0.72;

export interface Body {
  cue: Cue;
  isWaiting: boolean;
  person: Person;
  pose: Pose;
  /** 1 right after a nod, 0 at rest. */
  pulse: number;
  wakeAt: number;
}

export function createBody(person: Person): Body {
  const pose: Pose = {
    facing: person.idle,
    isTakingPart: false,
    presence: 1,
    step: 0,
  };
  return {
    cue: { delay: 0, next: pose, until: pose },
    isWaiting: false,
    person,
    pose: { ...pose },
    pulse: 0,
    wakeAt: 0,
  };
}

/** The shortest way round, between -180 and 180 degrees. */
function turnBetween(from: number, to: number) {
  const turn = (to - from) % FULL_TURN;
  if (turn > Math.PI) {
    return turn - FULL_TURN;
  }
  return turn < -Math.PI ? turn + FULL_TURN : turn;
}

export function giveCue(body: Body, cue: Cue, now: number) {
  body.cue = cue;
  body.wakeAt = now + cue.delay;
  body.isWaiting = true;
}

/** Skips the way there: for a page that stands still. */
export function settleBody(body: Body) {
  body.pose = { ...body.cue.next };
  body.isWaiting = false;
  body.pulse = 0;
}

export function nod(body: Body) {
  body.pulse = 1;
}

export function pulseScale(pulse: number) {
  return 1 + Math.sin(Math.PI * (1 - pulse)) * PULSE_HEIGHT;
}

function glance(body: Body, facing: number, pointer: Point | null) {
  if (!pointer) {
    return facing;
  }
  const across = pointer.x - body.person.x;
  const down = pointer.y - body.person.y;
  const distance = Math.hypot(across, down);
  if (distance > GLANCE_REACH || distance < 1) {
    return facing;
  }
  const interest = 1 - (distance / GLANCE_REACH) ** 2;
  const turn = turnBetween(facing, Math.atan2(down, across));
  return facing + turn * interest * GLANCE_SHARE;
}

export interface Tick {
  now: number;
  pointer: Point | null;
  step: number;
}

/** Moves one person a little closer to their cue. False once they are there. */
export function moveBody(body: Body, { now, pointer, step }: Tick) {
  const { pose } = body;
  const isAwake = !body.isWaiting || now >= body.wakeAt;
  const goal = isAwake ? body.cue.next : body.cue.until;
  const reactsNow = body.isWaiting && isAwake && body.cue.delay > 0;
  if (goal.isTakingPart && (reactsNow || !pose.isTakingPart)) {
    body.pulse = 1;
  }
  body.isWaiting = !isAwake;
  pose.isTakingPart = goal.isTakingPart;

  const turn = turnBetween(pose.facing, glance(body, goal.facing, pointer));
  const walk = goal.step - pose.step;
  const appear = goal.presence - pose.presence;
  body.pulse = Math.max(0, body.pulse - step / PULSE_MS);

  const isTurning = Math.abs(turn) > SETTLED_ANGLE;
  const isWalking = Math.abs(walk) > SETTLED_LENGTH;
  const isAppearing = Math.abs(appear) > SETTLED_LENGTH;
  pose.facing += isTurning ? turn * (1 - Math.exp(-step / TURN_MS)) : turn;
  pose.step += isWalking ? walk * (1 - Math.exp(-step / STEP_MS)) : walk;
  pose.presence += isAppearing
    ? appear * (1 - Math.exp(-step / APPEAR_MS))
    : appear;
  return !isAwake || isTurning || isWalking || isAppearing || body.pulse > 0;
}
