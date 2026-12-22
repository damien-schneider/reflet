import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

const MAX_LANE_SIZE = 500;
const ORDER_STEP = 1000;

type Card = Pick<
  Doc<"feedback">,
  "_id" | "createdAt" | "roadmapOrder" | "voteCount"
>;

const orderOf = (card: Pick<Card, "roadmapOrder">): number =>
  card.roadmapOrder ?? 0;

/** Top to bottom: placed by hand first, then the most voted, then the oldest. */
export const compareInLane = (a: Card, b: Card): number =>
  orderOf(a) - orderOf(b) ||
  b.voteCount - a.voteCount ||
  a.createdAt - b.createdAt;

const laneCards = async (
  ctx: QueryCtx,
  moved: { _id: Id<"feedback">; laneId: Id<"organizationStatuses"> }
): Promise<Doc<"feedback">[]> => {
  const cards = await ctx.db
    .query("feedback")
    .withIndex("by_org_status_id", (q) =>
      q.eq("organizationStatusId", moved.laneId)
    )
    .filter((q) =>
      q.and(
        q.eq(q.field("deletedAt"), undefined),
        q.neq(q.field("isMerged"), true),
        q.neq(q.field("_id"), moved._id)
      )
    )
    .take(MAX_LANE_SIZE);
  return cards.sort(compareInLane);
};

const dropIndex = (cards: Card[], drop: DropPosition): number => {
  const before = cards.findIndex((card) => card._id === drop.beforeId);
  if (before !== -1) {
    return before;
  }
  const after = cards.findIndex((card) => card._id === drop.afterId);
  return after === -1 ? -1 : after + 1;
};

export interface DropPosition {
  /** The moved request goes right below this one. */
  afterId?: Id<"feedback">;
  /** The moved request goes right above this one. */
  beforeId?: Id<"feedback">;
}

/** The neighbours a card has now, so that a move can be put back. */
export const currentNeighbours = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<DropPosition> => {
  if (!feedback.organizationStatusId || feedback.roadmapOrder === undefined) {
    return {};
  }
  const cards = await laneCards(ctx, {
    _id: feedback._id,
    laneId: feedback.organizationStatusId,
  });
  const below = cards.findIndex((card) => compareInLane(card, feedback) > 0);
  const index = below === -1 ? cards.length : below;
  return { afterId: cards[index - 1]?._id, beforeId: cards[index]?._id };
};

/**
 * The order value that puts a card where it was dropped. Undefined when it was
 * dropped on the lane itself, or next to a card that has left it: the card then
 * takes its natural place, by votes.
 */
export const orderForDrop = async (
  ctx: MutationCtx,
  moved: { _id: Id<"feedback">; laneId: Id<"organizationStatuses"> },
  drop: DropPosition
): Promise<number | undefined> => {
  if (!(drop.beforeId || drop.afterId)) {
    return;
  }
  const cards = await laneCards(ctx, moved);
  const index = dropIndex(cards, drop);
  if (index === -1) {
    return;
  }
  const above = cards.slice(0, index);
  const next = cards[index];
  const previous = above.at(-1);
  if (!previous) {
    return next ? orderOf(next) - ORDER_STEP : undefined;
  }
  if (!next) {
    return orderOf(previous) + ORDER_STEP;
  }
  if (orderOf(previous) < orderOf(next)) {
    return (orderOf(previous) + orderOf(next)) / 2;
  }

  // The cards around the gap share one value: spread the ones above it upwards.
  const tied = above.filter((card) => orderOf(card) === orderOf(next));
  const ceiling = above.at(-tied.length - 1);
  const room = ceiling
    ? orderOf(next) - orderOf(ceiling)
    : ORDER_STEP * (tied.length + 2);
  const step = room / (tied.length + 2);
  const top = orderOf(next) - room;
  for (const [position, card] of tied.entries()) {
    await ctx.db.patch(card._id, { roadmapOrder: top + step * (position + 1) });
  }
  return orderOf(next) - step;
};
