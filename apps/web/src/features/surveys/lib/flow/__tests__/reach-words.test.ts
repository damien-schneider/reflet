import { expect, it } from "vitest";
import { reachWords } from "@/features/surveys/lib/flow/reach-words";

const words = (stats: Partial<Parameters<typeof reachWords>[0]>) =>
  reachWords({
    answered: 0,
    left: 0,
    reached: 57,
    stillAnswering: 0,
    ...stats,
  })?.replaceAll("\u00a0", " ");

it("tells who left from who may still go on", () => {
  expect(reachWords(undefined)).toBeNull();
  expect(words({})).toBe("Reached 57");
  expect(words({ left: 4 })).toBe("Reached 57 · 4 left here");
  expect(words({ stillAnswering: 1 })).toBe("Reached 57 · 1 still answering");
  expect(words({ left: 4, stillAnswering: 2 })).toBe(
    "Reached 57 · 4 left here · 2 still answering"
  );
});
