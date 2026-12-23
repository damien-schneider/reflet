import type { FlowSlot } from "@/features/surveys/lib/flow/map/layout";

export const FLOW_NODE_WIDTH = 256;
const LANE_GAP = 48;
export const FLOW_LANE_PITCH = FLOW_NODE_WIDTH + LANE_GAP;
export const FLOW_LEVEL_GAP = 72;
/** A card with a title of one line, until the real one has been measured. */
const USUAL_HEIGHT = 74;

/** Where a card stands. Cards of one level share a top and the room below it. */
export type FlowPlace = FlowSlot & {
  /** The end of the tallest card of the level. */
  bottom: number;
  x: number;
  y: number;
};

/** By node. Cards fit their text, so their heights differ. */
export type CardSizes = Readonly<Record<string, { height: number }>>;

/** Every level starts the same distance under the one above it, however tall that is. */
export const placeFlow = (
  slots: readonly FlowSlot[],
  sizes: CardSizes
): FlowPlace[] => {
  const levelHeights = new Map<number, number>();
  for (const { id, level } of slots) {
    const height = sizes[id]?.height ?? USUAL_HEIGHT;
    levelHeights.set(level, Math.max(levelHeights.get(level) ?? 0, height));
  }
  const tops = new Map<number, number>();
  let top = 0;
  for (const level of [...levelHeights.keys()].sort((a, b) => a - b)) {
    tops.set(level, top);
    top += (levelHeights.get(level) ?? 0) + FLOW_LEVEL_GAP;
  }
  return slots.map((slot) => {
    const y = tops.get(slot.level) ?? 0;
    return {
      ...slot,
      bottom: y + (levelHeights.get(slot.level) ?? 0),
      x: slot.lane * FLOW_LANE_PITCH,
      y,
    };
  });
};
