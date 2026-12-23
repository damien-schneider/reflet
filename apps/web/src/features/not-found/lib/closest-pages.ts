export interface KnownPage {
  description: string;
  href: string;
  title: string;
}

const WORD_BREAK = /[^a-z0-9]+/;
const SHORTEST_WORD = 2;
/** From here on, half of the address is right. */
const CLOSE_ENOUGH = 0.5;
const MOST_SUGGESTIONS = 3;
/** Pages that fit this much worse than the best one are only noise. */
const RUNNER_UP_GAP = 0.1;
/** How much words count that the address does not have. */
const EXTRA_WORD_COST = 0.02;

const wordsOf = (text: string): string[] =>
  text
    .toLowerCase()
    .split(WORD_BREAK)
    .filter((word) => word.length >= SHORTEST_WORD);

const pairsOf = (word: string): string[] =>
  Array.from({ length: word.length - 1 }, (_, at) => word.slice(at, at + 2));

/** 1 for the same word, 0 for words without two letters in common. */
function likeness(a: string, b: string): number {
  if (a === b) {
    return 1;
  }
  const rest = pairsOf(b);
  const total = a.length - 1 + rest.length;
  let shared = 0;
  for (const pair of pairsOf(a)) {
    const at = rest.indexOf(pair);
    if (at !== -1) {
      rest.splice(at, 1);
      shared += 1;
    }
  }
  return (2 * shared) / total;
}

function score(asked: readonly string[], page: KnownPage): number {
  const known = wordsOf(page.href);
  const found = asked.reduce(
    (sum, word) =>
      sum + Math.max(0, ...known.map((other) => likeness(word, other))),
    0
  );
  const extra = Math.max(0, known.length - asked.length);
  return found / asked.length - extra * EXTRA_WORD_COST;
}

/** The pages an address was probably meant for, the likeliest first. */
export function closestPages(
  path: string,
  pages: readonly KnownPage[]
): KnownPage[] {
  const asked = wordsOf(path);
  if (asked.length === 0) {
    return [];
  }
  const ranked = pages
    .map((page) => ({ page, score: score(asked, page) }))
    .toSorted((a, b) => b.score - a.score);
  const least = Math.max(CLOSE_ENOUGH, (ranked[0]?.score ?? 0) - RUNNER_UP_GAP);
  return ranked
    .filter((entry) => entry.score >= least)
    .slice(0, MOST_SUGGESTIONS)
    .map(({ page }) => page);
}
