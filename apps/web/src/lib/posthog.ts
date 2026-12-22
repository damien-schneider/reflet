import { env } from "@reflet/env/web";
import type { PostHog } from "posthog-js";
import { hasAnalyticsConsent } from "@/lib/cookie-consent";
import { stripUrlQueriesBeforeSend } from "@/lib/posthog-url-privacy";

const isConfigured =
  Boolean(env.NEXT_PUBLIC_POSTHOG_KEY) && env.NODE_ENV !== "development";

let starting: Promise<PostHog | null> | undefined;

const start = async (key: string): Promise<PostHog | null> => {
  const module = await import("posthog-js").catch(() => null);
  return (
    module?.default.init(key, {
      api_host: env.NEXT_PUBLIC_POSTHOG_HOST,
      before_send: stripUrlQueriesBeforeSend,
      capture_exceptions: true,
      defaults: "2026-01-30",
      disable_capture_url_hashes: true,
      person_profiles: "identified_only",
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: "[data-ph-mask]",
      },
      ui_host: "https://eu.posthog.com",
    }) ?? null
  );
};

/**
 * PostHog, or nothing while the visitor has not allowed analytics. Its code is
 * downloaded and started once, the first time it is allowed and asked for.
 */
export function loadPostHog(): Promise<PostHog | null> {
  const key = env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!(key && isConfigured && hasAnalyticsConsent())) {
    return Promise.resolve(null);
  }
  starting ??= start(key);
  return starting;
}
