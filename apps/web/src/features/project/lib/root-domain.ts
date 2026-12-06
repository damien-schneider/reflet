import { env } from "@reflet/env/web";

/** Each organization is served at `<slug>.<ROOT_DOMAIN>` and `<ROOT_DOMAIN>/<slug>`. */
export const ROOT_DOMAIN = env.NEXT_PUBLIC_ROOT_DOMAIN ?? "reflet.app";
