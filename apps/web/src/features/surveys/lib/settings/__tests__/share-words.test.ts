import { describe, expect, it } from "vitest";
import { shareWords } from "@/features/surveys/lib/settings/share-words";

const SHARE = /^about (\d+) in (\d+)$/;

/** The least and the most people the words can mean, in percent. */
const meaningOf = (words: string): [least: number, most: number] => {
  if (words === "nearly everyone") {
    return [95, 100];
  }
  const [, some, all] = SHARE.exec(words) ?? [];
  const percent = (Number(some) / Number(all)) * 100;
  return [percent, percent];
};

describe("the share of people in words", () => {
  it.each(Array.from({ length: 99 }, (_, index) => index + 1))(
    "is at most 5 points off for %i%%",
    (percent) => {
      const [least, most] = meaningOf(shareWords(percent) ?? "");
      expect(percent).toBeGreaterThanOrEqual(least - 5);
      expect(percent).toBeLessThanOrEqual(most + 5);
    }
  );

  it.each([
    [1, "about 1 in 100"],
    [10, "about 1 in 10"],
    [33, "about 1 in 3"],
    [50, "about 1 in 2"],
    [67, "about 2 in 3"],
    [75, "about 3 in 4"],
    [90, "about 9 in 10"],
    [99, "nearly everyone"],
  ])("says %i%% as %s", (percent, words) => {
    expect(shareWords(percent)).toBe(words);
  });

  it.each([0, 100, 120, Number.NaN])("has no words for %d%%", (percent) => {
    expect(shareWords(percent)).toBeNull();
  });
});
