const AND_LIST = new Intl.ListFormat("en", { type: "conjunction" });
const OR_LIST = new Intl.ListFormat("en", { type: "disjunction" });

/** "Mail, chat, and forms". */
export const andWords = (items: readonly string[]): string =>
  AND_LIST.format(items);

/** "2, 3, or 4". */
export const orWords = (items: readonly string[]): string =>
  OR_LIST.format(items);
