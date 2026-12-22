const EXPIRES_IN_SECONDS = 86_400;
const MILLISECONDS_PER_SECOND = 1000;

export interface WidgetUser {
  avatar?: string;
  email?: string;
  id: string;
  name?: string;
}

/** `btoa` alone throws on a name such as "Zoë 🌿". */
const toBase64 = (value: unknown): string =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))));

/**
 * Says who the page claims its visitor is. Nobody signed it, so Reflet writes
 * the name on what they send and refuses to vote or comment for them. The
 * site's server makes the signed one.
 */
export const unsignedUserToken = (user: WidgetUser): string => {
  const now = Math.floor(Date.now() / MILLISECONDS_PER_SECOND);
  const payload = {
    email: user.email,
    exp: now + EXPIRES_IN_SECONDS,
    iat: now,
    id: user.id,
    name: user.name,
  };
  return `${toBase64({ alg: "none", typ: "JWT" })}.${toBase64(payload)}.`;
};
