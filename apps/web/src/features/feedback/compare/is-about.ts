import type { RequestCard } from "@/features/feedback/workspace/types";

const MIN_LENGTH = 4;
const SPACES = /\s+/;

const wordsOf = (text: string): string[] =>
  text
    .toLowerCase()
    .split(SPACES)
    .filter((word) => word.length >= MIN_LENGTH);

/** Search also finds "for the". Only words that carry a meaning count here. */
export const isAbout = (text: string) => {
  const words = wordsOf(text);
  return ({
    description,
    title,
  }: Pick<RequestCard, "description" | "title">): boolean => {
    const about = `${title} ${description}`.toLowerCase();
    return words.some((word) => about.includes(word));
  };
};
