"use client";

import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { env } from "@reflet/env/web";
import dynamic from "next/dynamic";
import type { PostHog } from "posthog-js";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { KeepAliveConvexClient } from "@/lib/keep-alive-convex-client";
import { loadPostHog } from "@/lib/posthog";

const PostHogIdentifier = dynamic(
  () =>
    import("@/components/posthog-identifier").then((m) => ({
      default: m.PostHogIdentifier,
    })),
  { ssr: false }
);

const convex = new KeepAliveConvexClient(env.NEXT_PUBLIC_CONVEX_URL);

export function Providers({
  children,
  initialToken,
}: {
  children: React.ReactNode;
  initialToken?: string;
}) {
  const [posthog, setPosthog] = useState<PostHog | null>(null);

  useEffect(() => {
    loadPostHog().then(setPosthog);
  }, []);

  return (
    <ConvexBetterAuthProvider
      authClient={authClient}
      client={convex}
      initialToken={initialToken}
    >
      {posthog && <PostHogIdentifier posthog={posthog} />}
      {children}
    </ConvexBetterAuthProvider>
  );
}
