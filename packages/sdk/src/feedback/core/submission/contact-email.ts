/** What the server accepts. A field for emails alone lets `ada@company` through. */
export const CONTACT_EMAIL_PATTERN = String.raw`[^\s@]+@[^\s@]+\.[^\s@]+`;
