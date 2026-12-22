"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { useConvexAuth } from "convex/react";
import { useSetAtom } from "jotai";
import Link from "next/link";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { EmptyState } from "@/components/state/empty-state";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { PortalFrame } from "@/features/portal/shell/frame/portal-frame";
import { BASE_URL } from "@/lib/seo-config";
import { signInForAtom } from "@/store/portal";

/** The shape of a portal while we find out whose it is. */
export function PortalSkeleton() {
  return (
    <div data-scale="portal">
      <PortalFrame className="flex h-14 items-center gap-2.5 md:h-18">
        <Skeleton className="size-8" shape="circle" />
        <Skeleton className="h-5 w-24" />
      </PortalFrame>
      <PortalFrame className="flex flex-col gap-6 pt-8">
        <Skeleton className="h-9 w-72 max-w-full" />
        <Skeleton className="h-11 w-full" shape="panel" />
        <ListSkeleton label="Loading" rows={4} shape="request" />
      </PortalFrame>
    </div>
  );
}

/**
 * A private portal is "not found" for anyone outside it, so a signed-out
 * member gets a way in instead of a dead end.
 */
function MissingSlug() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const signInFor = useSetAtom(signInForAtom);
  const canSignIn = !(isAuthenticated || isLoading);
  return (
    <EmptyState
      action={
        canSignIn ? (
          <Button onClick={() => signInFor(null)} size="lg" variant="solid">
            Sign in
          </Button>
        ) : undefined
      }
      className="flex-1"
      description={
        isAuthenticated
          ? "Check the link, or ask the team that shared it for the right address."
          : "Check the link. If the board is private, sign in with an account that belongs to it."
      }
      headingLevel={1}
      title="Workspace not found"
    >
      <ButtonLink render={<Link href="/" />} size="lg" variant="surface">
        Go to homepage
      </ButtonLink>
    </EmptyState>
  );
}

export function PortalMissing({ source }: { source: PortalSource }) {
  return (
    <main className="flex min-h-dvh flex-col px-4" data-scale="portal">
      {"slug" in source ? (
        <MissingSlug />
      ) : (
        <EmptyState
          className="flex-1"
          description="No workspace is set up for this domain yet."
          headingLevel={1}
          title="Site not found"
        >
          <ButtonLink href={BASE_URL} size="lg" variant="surface">
            Go to Reflet
          </ButtonLink>
        </EmptyState>
      )}
    </main>
  );
}

/** A mistyped address inside a portal. The header still leads everywhere. */
export function PortalPageMissing({ home }: { home: string }) {
  return (
    <EmptyState
      action={
        <ButtonLink render={<Link href={home} />} size="lg" variant="surface">
          See all ideas
        </ButtonLink>
      }
      className="flex-1"
      description="The address may be mistyped, or the page was removed."
      headingLevel={1}
      title="This page isn’t here"
    />
  );
}
