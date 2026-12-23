const EVERYONE_PERCENT = 100;
const NEARLY_EVERYONE_PERCENT = 95;

/** Shares people picture easily. Below them "1 in 7" is just as easy. */
const SHARES = [
  [2, 5],
  [3, 5],
  [2, 3],
  [3, 4],
  [4, 5],
  [9, 10],
] as const;

/** "about 2 in 3" for 67 percent: never more than 5 points off. */
export const shareWords = (percent: number): string | null => {
  if (!(percent >= 1 && percent < EVERYONE_PERCENT)) {
    return null;
  }
  if (percent >= NEARLY_EVERYONE_PERCENT) {
    return "nearly everyone";
  }
  const missBy = ([some, all]: readonly [number, number]) =>
    Math.abs((some / all) * EVERYONE_PERCENT - percent);
  const oneIn = [
    1,
    Math.max(2, Math.round(EVERYONE_PERCENT / percent)),
  ] as const;
  const [some, all] = SHARES.reduce<readonly [number, number]>(
    (best, share) => (missBy(share) < missBy(best) ? share : best),
    oneIn
  );
  return `about ${some} in ${all}`;
};
