import { z } from "zod";
import type { env } from "./web";

const text = z.string().min(1);

const SETTINGS = {
  NEXT_PUBLIC_CONVEX_SITE_URL: z.url(),
  NEXT_PUBLIC_CONVEX_URL: z.url(),
  NEXT_PUBLIC_POSTHOG_HOST: z.url().optional(),
  NEXT_PUBLIC_POSTHOG_KEY: text.optional(),
  NEXT_PUBLIC_REFLET_PUBLIC_KEY: text,
  NEXT_PUBLIC_ROOT_DOMAIN: text.optional(),
  NEXT_PUBLIC_SITE_URL: z.url().optional(),
  NEXT_PUBLIC_SKIP_EMAIL_VERIFICATION: text.optional(),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: text,
  NODE_ENV: z.enum(["development", "production", "test"]),
} satisfies Record<keyof typeof env, z.ZodType>;

/** Stops a build or a start with a wrong public setting, and says which. */
export function checkWebEnv(values: typeof env): void {
  const result = z.object(SETTINGS).safeParse(values);
  if (!result.success) {
    throw new Error(
      `Wrong public settings for the web app:\n${z.prettifyError(result.error)}`
    );
  }
}
