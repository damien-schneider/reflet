import type { Person } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import type {
  Box,
  Point,
} from "@/features/homepage/components/hero/crowd/crowd-zones";
import {
  centerOf,
  isInside,
} from "@/features/homepage/components/hero/crowd/crowd-zones";

export type Moment = "ask" | "ship" | "survey" | "vote";

export interface CrowdScene {
  /** How much of the crowd listens, 0 to 1. Grows while the visitor types. */
  attention: number;
  moment: Moment;
  /** Everybody who takes part, the asker left out. */
  participants: number;
  /** Seats the visitor picked by hand. They join after the nearest ones. */
  recruits: readonly number[];
}

export interface CrowdStage {
  asker: Point;
  /** The card people make room for. */
  card: Box | null;
  /** Room of the largest card, so whoever agrees stays visible throughout. */
  reserve: Box | null;
}

export interface Pose {
  facing: number;
  isTakingPart: boolean;
  presence: number;
  /** Pixels taken towards the asker. */
  step: number;
}

export interface Cue {
  /** Milliseconds before this person reacts. */
  delay: number;
  next: Pose;
  /** What they do until then. */
  until: Pose;
}

export const JOIN_INTERVAL_MS = 55;
export const ANSWER_INTERVAL_MS = 40;
/** The question travels through the crowd. */
export const SPREAD_MS_PER_PIXEL = 0.6;
const LOOK_AWAY_MS = 260;
const LONGEST_STEP = 8;
const CLOSEST_TO_ASKER = 40;
const CARD_MARGIN = 14;

/** The nearest people first, then whoever the visitor picked. */
export function participantOrder(
  people: readonly Person[],
  scene: Pick<CrowdScene, "participants" | "recruits">,
  reserve: Box | null
): number[] {
  const seated = new Set(people.map((person) => person.id));
  const recruits = scene.recruits.filter((id) => seated.has(id));
  const picked = new Set(recruits);
  const nearest = people
    .filter(
      (person) =>
        !(
          picked.has(person.id) ||
          (reserve && isInside(reserve, person, CARD_MARGIN))
        )
    )
    .toSorted((one, other) => one.distance - other.distance)
    .slice(0, Math.max(0, scene.participants - recruits.length))
    .map((person) => person.id);
  return [...nearest, ...recruits].slice(0, scene.participants);
}

const INTERVAL_MS: Record<Moment, number> = {
  ask: 0,
  ship: 0,
  survey: ANSWER_INTERVAL_MS,
  vote: JOIN_INTERVAL_MS,
};

interface CastOptions {
  people: readonly Person[];
  previous: Moment | null;
  scene: CrowdScene;
  stage: CrowdStage;
}

/** Tells every person what to do when the scene changes. Pure, so it is tested. */
export function castScene({
  people,
  previous,
  scene,
  stage,
}: CastOptions): Map<number, Cue> {
  const isNewMoment = previous !== scene.moment;
  const order = new Map(
    scene.moment === "ask"
      ? []
      : participantOrder(people, scene, stage.reserve).map((id, index) => [
          id,
          index,
        ])
  );
  const farthest = Math.max(...people.map((person) => person.distance), 1);
  const cardCenter = stage.card ? centerOf(stage.card) : stage.asker;

  return new Map(
    people.map((person) => {
      const place = order.get(person.id);
      const isTakingPart = place !== undefined;
      const isListening =
        scene.moment !== "ask" || person.distance <= farthest * scene.attention;
      const towardsAsker = person.bearing + person.lean;
      const looksAtCard =
        isTakingPart && (scene.moment === "ship" || scene.moment === "survey");
      const towardsCard =
        Math.atan2(cardCenter.y - person.y, cardCenter.x - person.x) +
        person.lean;
      const listening = looksAtCard ? towardsCard : towardsAsker;
      const presence =
        stage.card && isInside(stage.card, person, CARD_MARGIN) ? 0 : 1;
      const next: Pose = {
        facing: isListening ? listening : person.idle,
        isTakingPart,
        presence,
        step: isTakingPart
          ? Math.min(
              LONGEST_STEP,
              Math.max(0, person.distance - CLOSEST_TO_ASKER)
            )
          : 0,
      };
      const looksAwayFirst = isNewMoment && scene.moment === "ask";
      const until: Pose = {
        ...next,
        facing: looksAwayFirst ? person.idle : towardsAsker,
        isTakingPart: isTakingPart && scene.moment !== "vote",
        step: scene.moment === "vote" ? 0 : next.step,
      };
      return [
        person.id,
        { delay: delayFor({ isNewMoment, person, place, scene }), next, until },
      ];
    })
  );
}

function delayFor({
  isNewMoment,
  person,
  place,
  scene,
}: {
  isNewMoment: boolean;
  person: Person;
  place: number | undefined;
  scene: CrowdScene;
}) {
  if (!isNewMoment) {
    return 0;
  }
  if (scene.moment === "ask") {
    return LOOK_AWAY_MS + person.distance * SPREAD_MS_PER_PIXEL;
  }
  return place === undefined ? 0 : place * INTERVAL_MS[scene.moment];
}
