import type { Infer } from "convex/values";
import { v } from "convex/values";
import { z } from "zod";

const MAX_FIELDS = 12;
const MAX_KEY_LENGTH = 40;
const MAX_VALUE_LENGTH = 120;

export const appField = v.object({
  key: v.string(),
  value: v.union(v.boolean(), v.number(), v.string()),
});

export type AppField = Infer<typeof appField>;

const metadataRecord = z.record(z.string(), z.unknown());
const primitive = z.union([
  z.boolean(),
  z.number(),
  z.string().trim().min(1).max(MAX_VALUE_LENGTH),
]);

const WORD_START = /([a-z0-9])([A-Z])/g;
const NOT_A_WORD = /[^a-z0-9]+/;
const SECRET_WORDS = new Set([
  "apikey",
  "auth",
  "authorization",
  "card",
  "cookie",
  "credential",
  "credentials",
  "cvc",
  "cvv",
  "hash",
  "iban",
  "jwt",
  "key",
  "keys",
  "otp",
  "passcode",
  "passphrase",
  "passwd",
  "password",
  "pin",
  "private",
  "pwd",
  "secret",
  "secrets",
  "session",
  "signature",
  "ssn",
  "token",
  "tokens",
]);
/** Joined spellings such as `accesstoken` or `userpassword`. */
const SECRET_ENDINGS = /(?:apikey|passw(?:or)?d|secret|token)$/;
const SECRET_VALUES = [
  /^eyJ[\w-]+\.[\w-]+/,
  /^(?:sk|pk|rk|whsec|ghp|gho|ghs|glpat|xox[abps]|fb_(?:sec|pub)|AKIA)[-_A-Z0-9]/,
  /-----BEGIN /,
  /^Bearer\s/i,
];

const looksSecret = (key: string, value: AppField["value"]): boolean => {
  const words = key
    .replace(WORD_START, "$1 $2")
    .toLowerCase()
    .split(NOT_A_WORD);
  return (
    words.some((word) => SECRET_WORDS.has(word) || SECRET_ENDINGS.test(word)) ||
    (typeof value === "string" &&
      SECRET_VALUES.some((pattern) => pattern.test(value)))
  );
};

/**
 * What the customer's app says about a person, safe to print on a card: plain
 * values only, a few of them, and nothing that looks like a credential.
 */
export const appFieldsOf = (metadata: unknown): AppField[] => {
  const record = metadataRecord.safeParse(metadata);
  if (!record.success) {
    return [];
  }
  const fields: AppField[] = [];
  for (const [key, raw] of Object.entries(record.data)) {
    const value = primitive.safeParse(raw);
    const isShown =
      value.success &&
      key.length <= MAX_KEY_LENGTH &&
      !looksSecret(key, value.data);
    if (isShown) {
      fields.push({ key, value: value.data });
    }
    if (fields.length === MAX_FIELDS) {
      break;
    }
  }
  return fields;
};
