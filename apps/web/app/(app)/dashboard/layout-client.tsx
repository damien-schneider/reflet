"use client";

import { AppShell } from "@ctrl-ui/react/ui/app-shell";
import { useConvexAuth } from "convex/react";
import { usePathname, useSearchParams } from "next/navigation";
import { AuthPage } from "@/features/auth/components/auth-page";
import UnifiedAuthForm from "@/features/auth/components/unified-auth/unified-auth-form";
import { DashboardFrame } from "@/features/dashboard/components/frame/dashboard-frame";
import { FrameContent } from "@/features/dashboard/components/frame/frame-content";
import { FrameBoundary } from "@/features/dashboard/components/frame/frame-errors";
import { PageLoading } from "@/features/dashboard/components/frame/frame-loading";
import { FrameTitle } from "@/features/dashboard/components/frame/frame-title";
import { Navigation } from "@/features/dashboard/components/frame/navigation";
import { useIsClient } from "@/hooks/use-browser-value";
import { pageTitle } from "@/lib/page-title";

/** Signed in, people land on the very view they opened, filters included. */
function DashboardSignIn({ pathname }: { pathname: string }) {
  const query = useSearchParams()?.toString();
  const opened = query ? `${pathname}?${query}` : pathname;
  return (
    <AuthPage>
      <title>{pageTitle("Sign in")}</title>
      <UnifiedAuthForm
        redirectTo={opened === "/dashboard" ? undefined : opened}
      />
    </AuthPage>
  );
}

export default function DashboardLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const pathname = usePathname() ?? "/dashboard";
  const isClient = useIsClient();
  const isPending = !isClient || isLoading;

  if (!(isPending || isAuthenticated)) {
    return <DashboardSignIn pathname={pathname} />;
  }

  return (
    <AppShell
      keyboardShortcut={null}
      open={false}
      persistOpen={false}
      scroll="inset"
      style={{ "--sidebar-width-icon": "3.5rem" }}
    >
      {isPending ? (
        <>
          <FrameTitle pathname={pathname} />
          <Navigation
            isLoading
            org={undefined}
            pathname={pathname}
            sections={[]}
          />
          <FrameContent>
            <PageLoading />
          </FrameContent>
        </>
      ) : (
        <FrameBoundary pathname={pathname}>
          <DashboardFrame>{children}</DashboardFrame>
        </FrameBoundary>
      )}
    </AppShell>
  );
}
