/** What one block can stand for, so a column never needs more than 20 of them. */
const UNIT_STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000] as const;
const MAX_BLOCKS = 20;

/** One block per person while that fits, then a rounder number. */
export const peoplePerBlock = (largestCount: number): number =>
  UNIT_STEPS.find((unit) => largestCount / unit <= MAX_BLOCKS) ??
  Math.ceil(largestCount / MAX_BLOCKS);

/** Rounded up, so a single person never disappears from the picture. */
export const blocksOf = (count: number, perBlock: number): number =>
  Math.ceil(count / perBlock);

/** `null` when a block is a person, which needs no explaining. */
export const unitWords = (perBlock: number): string | null =>
  perBlock === 1 ? null : `Each block is ${perBlock} people.`;
