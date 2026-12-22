/**
 * The public settings of the web app. Every page carries this file, so it
 * brings no validator along: next.config.ts checks the values once, with
 * ./web-check, before a build or a server starts.
 */
const given = (value: string | undefined): string | undefined =>
  value === "" ? undefined : value;

const required = (value: string | undefined, name: string): string => {
  if (!value) {
    throw new Error(`${name} is not set.`);
  }
  return value;
};

// Next replaces each of these by its value, so every name is written out.
export const env = {
  NEXT_PUBLIC_CONVEX_SITE_URL: required(
    process.env.NEXT_PUBLIC_CONVEX_SITE_URL,
    "NEXT_PUBLIC_CONVEX_SITE_URL"
  ),
  NEXT_PUBLIC_CONVEX_URL: required(
    process.env.NEXT_PUBLIC_CONVEX_URL,
    "NEXT_PUBLIC_CONVEX_URL"
  ),
  NEXT_PUBLIC_POSTHOG_HOST: given(process.env.NEXT_PUBLIC_POSTHOG_HOST),
  NEXT_PUBLIC_POSTHOG_KEY: given(process.env.NEXT_PUBLIC_POSTHOG_KEY),
  NEXT_PUBLIC_REFLET_PUBLIC_KEY:
    given(process.env.NEXT_PUBLIC_REFLET_PUBLIC_KEY) ??
    "fb_pub_suvdslc95ykmpl5uhfbqfszq",
  NEXT_PUBLIC_ROOT_DOMAIN: given(process.env.NEXT_PUBLIC_ROOT_DOMAIN),
  NEXT_PUBLIC_SITE_URL: given(process.env.NEXT_PUBLIC_SITE_URL),
  NEXT_PUBLIC_SKIP_EMAIL_VERIFICATION: given(
    process.env.NEXT_PUBLIC_SKIP_EMAIL_VERIFICATION
  ),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: required(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    "NEXT_PUBLIC_VAPID_PUBLIC_KEY"
  ),
  NODE_ENV: given(process.env.NODE_ENV) ?? "development",
} as const;
