import { countOf } from "@/lib/count-words";

/** Whoever hears about a move a few seconds from now, if anybody does. */
type Told = { name: string | null } | null;

/** Names the one person who hears. Says nothing when nobody does. */
const whoHears = (told: readonly Told[]): string | null => {
  const people = told.filter((person) => person !== null);
  if (people.length === 0) {
    return null;
  }
  return people.length === 1
    ? `${people[0]?.name ?? "The author"} gets a notification.`
    : `${countOf(people.length, "person", "people")} get a notification.`;
};

/** The toast after a move, with one entry for each request that moved. */
export const movedText = (
  stage: { name: string },
  told: readonly Told[]
): string => {
  const subject =
    told.length === 1 ? "Moved" : `${countOf(told.length, "request")} moved`;
  const moved = `${subject} to ${stage.name}`;
  const hears = whoHears(told);
  return hears ? `${moved}. ${hears}` : moved;
};
