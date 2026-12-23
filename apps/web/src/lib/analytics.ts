import { loadPostHog } from "@/lib/posthog";

interface AnalyticsEvents {
  ai_release_notes_generated: Record<string, never>;
  changelog_subscribed: { method: "authenticated" | "email" };
  feedback_created: { source: "admin" | "public_board" };
  feedback_voted: { action: "add" | "remove" };
  github_connected: Record<string, never>;
  member_invited: { role: "admin" | "member" };
  plan_upgrade_clicked: { plan: string; interval: "yearly" | "monthly" };
  release_published: { has_version: boolean };
  release_scheduled: { has_version: boolean };
  sign_in_completed: { method: "email" | "google" | "github" };
  sign_out: Record<string, never>;
  sign_up_completed: { method: "email" | "google" | "github" };
}

export async function capture<K extends keyof AnalyticsEvents>(
  ...args: AnalyticsEvents[K] extends Record<string, never>
    ? [event: K]
    : [event: K, properties: AnalyticsEvents[K]]
): Promise<void> {
  const [event, properties] = args;
  const posthog = await loadPostHog();
  posthog?.capture(event, properties);
}

/** Forgets who was signed in, so the next person is not taken for them. */
export async function resetAnalytics(): Promise<void> {
  const posthog = await loadPostHog();
  posthog?.reset();
}
