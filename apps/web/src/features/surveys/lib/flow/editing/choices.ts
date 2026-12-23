/** Splits a pasted list into options, one per line, without repeats. */
export const choicesFromPaste = (text: string): string[] => [
  ...new Set(
    text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
  ),
];

/** A name no other option has: two equal options could not be told apart. */
export const nextChoiceName = (choices: readonly string[]): string => {
  let number = choices.length + 1;
  while (choices.includes(`Option ${number}`)) {
    number += 1;
  }
  return `Option ${number}`;
};
