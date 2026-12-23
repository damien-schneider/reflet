const MAX_TITLE_LENGTH = 90;
/** Search reads a handful of words, so the first lines are plenty. */
const MAX_SEARCH_LENGTH = 200;

const SENTENCE_END = /(?<=[.?!])\s|\n/;
const FINAL_STOP = /[.\s]+$/;

/** What somebody said, as the start of a request. */
export interface RequestSource {
  body: string;
  subject?: string;
}

const shorten = (text: string): string => {
  if (text.length <= MAX_TITLE_LENGTH) {
    return text;
  }
  const cut = text.slice(0, MAX_TITLE_LENGTH);
  return `${cut.slice(0, cut.lastIndexOf(" ")).trimEnd()}…`;
};

/** The subject, else the first sentence. People rewrite it before saving. */
export const draftTitle = ({ body, subject }: RequestSource): string => {
  const sentence = body.trim().split(SENTENCE_END)[0] ?? "";
  return shorten((subject?.trim() || sentence).replace(FINAL_STOP, ""));
};

/** Finds requests like this one before anybody types. */
export const searchText = ({ body, subject }: RequestSource): string =>
  [subject, body].filter(Boolean).join(" ").trim().slice(0, MAX_SEARCH_LENGTH);
