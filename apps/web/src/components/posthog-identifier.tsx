"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useParams } from "next/navigation";
import type { PostHog } from "posthog-js";
import { useEffect, useRef } from "react";
import { useSideQuery } from "@/hooks/use-side-query";
import { authClient } from "@/lib/auth-client";

/** Tells PostHog who is signed in, and in which workspace they are. */
export function PostHogIdentifier({ posthog }: { posthog: PostHog }) {
  const { data: session } = authClient.useSession();
  const params = useParams();
  const rawOrgSlug = params?.orgSlug;
  const orgSlug = typeof rawOrgSlug === "string" ? rawOrgSlug : undefined;

  const { data: org } = useSideQuery(
    api.organizations.queries.getBySlug,
    orgSlug ? { slug: orgSlug } : "skip"
  );

  const lastIdentifiedUserId = useRef<string | null>(null);
  const lastGroupedOrgId = useRef<string | null>(null);

  // Identify user when session changes
  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId || userId === lastIdentifiedUserId.current) {
      return;
    }

    posthog.identify(userId, {
      email: session.user.email,
      name: session.user.name,
    });
    lastIdentifiedUserId.current = userId;
  }, [posthog, session?.user?.id, session?.user?.email, session?.user?.name]);

  // Set organization group when org context changes
  const subscriptionTier = org?.role ? org.subscriptionTier : undefined;
  useEffect(() => {
    const orgId = org?._id;
    if (!orgId || orgId === lastGroupedOrgId.current) {
      return;
    }

    posthog.group("organization", orgId, {
      name: org.name,
      slug: org.slug,
      subscription_tier: subscriptionTier,
    });
    lastGroupedOrgId.current = orgId;
  }, [posthog, org?._id, org?.name, org?.slug, subscriptionTier]);

  // Clear refs when user logs out (reset handled in sign-out handlers)
  useEffect(() => {
    if (!session?.user?.id) {
      lastIdentifiedUserId.current = null;
      lastGroupedOrgId.current = null;
    }
  }, [session?.user?.id]);

  return null;
}
