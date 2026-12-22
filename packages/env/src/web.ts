import { createEnv } from "@t3-oss/env-core";
// This file is in every page, marketing pages too: the small build of Zod.
import * as z from "zod/mini";

const text = z.string().check(z.minLength(1));

export const env = createEnv({
  client: {
    NEXT_PUBLIC_CONVEX_SITE_URL: z.url(),
    NEXT_PUBLIC_CONVEX_URL: z.url(),
    NEXT_PUBLIC_POSTHOG_HOST: z.optional(z.url()),
    NEXT_PUBLIC_POSTHOG_KEY: z.optional(text),
    NEXT_PUBLIC_REFLET_PUBLIC_KEY: z._default(
      text,
      "fb_pub_suvdslc95ykmpl5uhfbqfszq"
    ),
    NEXT_PUBLIC_ROOT_DOMAIN: z.optional(text),
    NEXT_PUBLIC_SITE_URL: z.optional(z.url()),
    NEXT_PUBLIC_SKIP_EMAIL_VERIFICATION: z.optional(z.string()),
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: text,
  },
  clientPrefix: "NEXT_PUBLIC_",
  emptyStringAsUndefined: true,
  runtimeEnv: {
    NEXT_PUBLIC_CONVEX_SITE_URL: process.env.NEXT_PUBLIC_CONVEX_SITE_URL,
    NEXT_PUBLIC_CONVEX_URL: process.env.NEXT_PUBLIC_CONVEX_URL,
    NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
    NEXT_PUBLIC_REFLET_PUBLIC_KEY: process.env.NEXT_PUBLIC_REFLET_PUBLIC_KEY,
    NEXT_PUBLIC_ROOT_DOMAIN: process.env.NEXT_PUBLIC_ROOT_DOMAIN,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SKIP_EMAIL_VERIFICATION:
      process.env.NEXT_PUBLIC_SKIP_EMAIL_VERIFICATION,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    NODE_ENV: process.env.NODE_ENV,
  },
  shared: {
    NODE_ENV: z._default(
      z.enum(["development", "production", "test"]),
      "development"
    ),
  },
});
