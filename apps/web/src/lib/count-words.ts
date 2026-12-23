interface PartialCount {
  count: number;
  /** There are more, and counting stopped here. */
  isPartial: boolean;
}

type Count = number | PartialCount;

const numberOf = (count: Count): number =>
  typeof count === "number" ? count : count.count;

/** "7", "1,234", "3,000+" when counting stopped there. */
export const countText = (count: Count): string => {
  const isPartial = typeof count === "number" ? false : count.isPartial;
  return `${numberOf(count).toLocaleString("en")}${isPartial ? "+" : ""}`;
};

/** The word that goes with a count: "1 person gets", "2 people get". */
export const wordFor = (count: Count, one: string, many: string): string =>
  numberOf(count) === 1 ? one : many;

/** "1 reply", "1,234 replies", "3,000+ replies". */
export const countOf = (count: Count, one: string, many = `${one}s`): string =>
  `${countText(count)} ${wordFor(count, one, many)}`;
