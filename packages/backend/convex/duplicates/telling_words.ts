/** Words any sentence has, in the languages people write to teams in most. */
const FILLER_WORDS = new Set(
  [
    "a about able add after again all also am an and any are as at be because",
    "been before but by can cannot could d did do does doing don from for get",
    "had has have hello help here hey hi how i if in instead into is it its just",
    "let like ll m make many maybe me more most my need new no not now of on one",
    "only or other our out please re s see should so some t than thank thanks",
    "that the their them then there these they this to too up us use using ve",
    "very want was way we were what when where which who why will with without",
    "would you your",
    "au aux avec avoir bonjour ce ces cette dans de des du elle en est et il ils",
    "je la le les leur merci mes mon nous ou où par pas peut plusieurs pour qu",
    "quand que qui sa sans ses si sont sur un une vos votre vous",
    "auf aus bei bitte das dem den der die ein eine einen für hallo ich ist kann",
    "mit nach nicht oder sich sie und von wenn werden wie wir zu zum zur",
    "como con cuando del el esta este gracias hola las lo los más muy o para pero",
    "por puede se sin su sus una y",
  ].flatMap((line) => line.split(" "))
);
const WORDS = /[\p{L}\p{N}]+/gu;
/** A search reads this many words and ignores the rest. */
const MAX_WORDS = 16;

const wordsOf = (text: string): string[] => [
  ...new Set(text.toLowerCase().match(WORDS)),
];

/**
 * What a text is about: its words without "the", "for" and the like, which are
 * in every request. One word alone is what somebody looks for, whatever it is.
 */
export const tellingWords = (text: string): string[] => {
  const words = wordsOf(text);
  return words.length === 1
    ? words
    : words.filter((word) => !FILLER_WORDS.has(word)).slice(0, MAX_WORDS);
};

/** How many of the words a text has, or the start of a longer one. */
export const countShared = (words: string[], text: string): number => {
  const theirs = wordsOf(text);
  return words.filter((word) => theirs.some((other) => other.startsWith(word)))
    .length;
};
