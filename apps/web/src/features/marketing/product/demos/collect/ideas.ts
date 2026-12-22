import type { Person } from "@/lib/person";

export interface Idea {
  author: Person;
  comments: number;
  id: string;
  title: string;
  votes: number;
}

export const IDEAS: readonly Idea[] = [
  {
    author: { name: "Sofia Klein" },
    comments: 12,
    id: "dark-mode",
    title: "Dark mode for the dashboard",
    votes: 47,
  },
  {
    author: { name: "Lucas Moreau" },
    comments: 8,
    id: "csv",
    title: "Export the roadmap to CSV",
    votes: 31,
  },
  {
    author: { name: "Priya Rao" },
    comments: 6,
    id: "slack",
    title: "Slack alerts for new feedback",
    votes: 24,
  },
  {
    author: { name: "Tomás Ortiz" },
    comments: 5,
    id: "okta",
    title: "Sign in with Okta",
    votes: 17,
  },
];

export const FIRST_DRAFT = "Dark theme for the dashboard";

export const MAX_TITLE_LENGTH = 60;

/** Words too common to say two ideas are alike. */
const SMALL_WORDS = new Set([
  "a",
  "an",
  "and",
  "for",
  "in",
  "my",
  "new",
  "of",
  "on",
  "please",
  "the",
  "to",
  "with",
]);
const SHORTEST_WORD = 3;
const WORDS = /[\p{L}\p{N}]+/gu;

const wordsOf = (text: string) =>
  (text.toLowerCase().match(WORDS) ?? []).filter(
    (word) => word.length >= SHORTEST_WORD && !SMALL_WORDS.has(word)
  );

/** The idea that shares the most words with what somebody is typing. */
export function findSimilarIdea(
  title: string,
  ideas: readonly Idea[]
): Idea | null {
  const typed = wordsOf(title);
  let best: { idea: Idea; shared: number } | null = null;
  for (const idea of ideas) {
    const own = wordsOf(idea.title);
    const shared = typed.filter((word) =>
      own.some((candidate) => candidate.startsWith(word))
    ).length;
    if (shared > (best?.shared ?? 0)) {
      best = { idea, shared };
    }
  }
  return best?.idea ?? null;
}
