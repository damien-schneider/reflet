import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { atom } from "jotai";

/** The card that is being dragged. */
export const liftedRequestIdAtom = atom<Id<"feedback"> | null>(null);

export interface DropTarget {
  /** Among the other cards of the lane. Null for "wherever its votes put it". */
  index: number | null;
  stageId: Id<"organizationStatuses">;
}

/** Where the lifted card would land. Null over its own place or no lane. */
export const dropTargetAtom = atom<DropTarget | null>(null);

/** A card that moved with the keyboard, so focus can follow it. */
export const followedRequestIdAtom = atom<Id<"feedback"> | null>(null);
