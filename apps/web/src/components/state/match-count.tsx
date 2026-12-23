import { countOf, wordFor } from "@/lib/count-words";

const matchText = (count: number, noun: string): string =>
  count === 0
    ? `No ${noun} matches`
    : `${countOf(count, noun)} ${wordFor(count, "matches", "match")}`;

/** Tells people who can’t see a list shrink how much of it is left. */
export function MatchCount({
  count,
  noun,
}: {
  /** Null while nothing narrows the list, or while it loads. */
  count: number | null;
  /** What the list holds: "request". */
  noun: string;
}) {
  return (
    <p className="sr-only" role="status">
      {count === null ? "" : matchText(count, noun)}
    </p>
  );
}
