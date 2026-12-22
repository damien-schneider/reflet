/** Brackets and quotes too: mail apps copy people as "Ada" <ada@acme.com>. */
const SEPARATORS = /[\s,;<>"]+/;
const EMAIL_SHAPE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Every address in what was typed or pasted, once each. */
export const splitEmails = (text: string): string[] => [
  ...new Set(
    text
      .split(SEPARATORS)
      .map((email) => email.toLowerCase())
      .filter(Boolean)
  ),
];

/** What to fix before anything is sent, or null. */
export const emailsProblem = (emails: readonly string[]): string | null => {
  if (emails.length === 0) {
    return "Write at least one email address.";
  }
  const wrong = emails.find((email) => !EMAIL_SHAPE.test(email));
  return wrong ? `${wrong} is not an email address.` : null;
};
