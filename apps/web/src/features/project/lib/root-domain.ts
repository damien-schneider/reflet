import { env } from "@reflet/env/web";

export const ROOT_DOMAIN = env.NEXT_PUBLIC_ROOT_DOMAIN ?? "reflet.app";

/**
 * The one address people see and share, the same as in every email. The portal
 * also answers at `<slug>.<ROOT_DOMAIN>`, but a visitor who signed in on Reflet
 * is not signed in there.
 */
export const portalAddress = (slug: string): string => `${ROOT_DOMAIN}/${slug}`;
