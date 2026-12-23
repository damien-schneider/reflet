"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { TextLink } from "@ctrl-ui/react/ui/typography";
import { BuildingsIcon, GlobeSimpleIcon } from "@phosphor-icons/react";
import { useConvexAuth } from "convex/react";
import { useSetAtom } from "jotai";
import Link from "next/link";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { EmptyState } from "@/components/state/empty-state";
import { MissingItem } from "@/components/state/missing-item";
import type { KnownPage } from "@/features/not-found/lib/closest-pages";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import {
  PortalFrame,
  PortalPage,
} from "@/features/portal/shell/frame/portal-frame";
import { pageTitle } from "@/lib/page-title";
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
      <PortalPage className="gap-6">
        <Skeleton className="h-9 w-72 max-w-full" />
        <Skeleton className="h-11 w-full" shape="panel" />
        <ListSkeleton label="Loading" rows={4} shape="request" />
      </PortalPage>
    </div>
  );
}

/**
 * A private portal is "not found" for anyone outside it, so a signed-out
 * member gets a way in instead of a dead end.
 */
function MissingSlug({ likelyPage }: { likelyPage: KnownPage | null }) {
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
      description={
        <>
          {isAuthenticated
            ? "Check the link, or ask the team that shared it for the right address."
            : "Check the link. If the board is private, sign in with an account that belongs to it."}
          {likelyPage ? (
            <span className="mt-3 block">
              Did you mean{" "}
              <TextLink render={<Link href={likelyPage.href} />}>
                {likelyPage.title}
              </TextLink>
              ?
            </span>
          ) : null}
        </>
      }
      headingLevel={1}
      icon={<BuildingsIcon aria-hidden="true" />}
      title="Workspace not found"
    >
      <ButtonLink render={<Link href="/" />} size="lg" variant="surface">
        Go to homepage
      </ButtonLink>
    </EmptyState>
  );
}

export function PortalMissing({
  likelyPage,
  source,
}: {
  likelyPage: KnownPage | null;
  source: PortalSource;
}) {
  return (
    <main className="flex min-h-dvh flex-col px-4" data-scale="portal">
      <title>
        {pageTitle("slug" in source ? "Workspace not found" : "Site not found")}
      </title>
      {"slug" in source ? (
        <MissingSlug likelyPage={likelyPage} />
      ) : (
        <EmptyState
          description="No workspace is set up for this domain yet."
          headingLevel={1}
          icon={<GlobeSimpleIcon aria-hidden="true" />}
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
    <MissingItem
      action={
        <ButtonLink render={<Link href={home} />} size="lg" variant="surface">
          See all ideas
        </ButtonLink>
      }
      description="The address may be mistyped, or the page was removed."
      headingLevel={1}
      thing="page"
    />
  );
}
