"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { PageScrollContext } from "@ctrl-ui/react/ui/page-layout";
import { api } from "@reflet/backend/convex/_generated/api";
import { Suspense, useEffect } from "react";
import type { KnownPage } from "@/features/not-found/lib/closest-pages";
import { canonicalOrgHref } from "@/features/organizations/lib/canonical-org-href";
import { useFinishAction } from "@/features/portal/hooks/use-finish-action";
import { usePortalState } from "@/features/portal/hooks/use-portal";
import { useTrackPages } from "@/features/portal/hooks/use-portal-pages";
import { useEarlyAction } from "@/features/portal/hooks/use-sign-in-for";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";
import { TeamReturn } from "@/features/portal/shell/nav/team-return";
import { usePortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { PortalFooter } from "@/features/portal/shell/portal-footer";
import { PortalHeader } from "@/features/portal/shell/portal-header";
import {
  PortalMissing,
  PortalSkeleton,
} from "@/features/portal/shell/portal-states";
import {
  COVER_CLASS,
  portalLookCss,
} from "@/features/portal-settings/lib/portal-look";
import { useSideQuery } from "@/hooks/use-side-query";
import { pageTitle } from "@/lib/page-title";

/** Links made before a rename land on the same page under the new address. */
function MovedPortal({
  current,
  requested,
}: {
  current: string;
  requested: string;
}) {
  useEffect(() => {
    const href = canonicalOrgHref(window.location, { current, requested });
    if (href) {
      window.location.replace(href);
    }
  }, [current, requested]);
  return <PortalSkeleton />;
}

/**
 * The workspace's own picture above the page, or a tint that fades out behind
 * its head: a headline has one line or three, so no edge can cut through it.
 */
function PortalCover({ org }: Pick<Portal, "org">) {
  const { cover, coverUrl } = org.portal;
  if (cover === "none" || (cover === "image" && !coverUrl)) {
    return null;
  }
  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute inset-x-0 top-0 -z-10",
        cover === "image"
          ? "top-14 h-30 md:top-18 md:h-46"
          : "h-80 mask-b-from-35% md:h-96",
        COVER_CLASS[cover]
      )}
      style={
        cover === "image"
          ? { backgroundImage: `url(${JSON.stringify(coverUrl)})` }
          : undefined
      }
    />
  );
}

interface PortalLayoutProps {
  children: React.ReactNode;
  hasStatusPage: boolean;
  /** Our own page the address may stand for when it is no workspace. */
  likelyPage: KnownPage | null;
  request: PortalRequest;
}

function ReadyPortal({
  children,
  hasStatusPage,
  portal,
}: Pick<PortalLayoutProps, "children" | "hasStatusPage"> & {
  portal: Portal;
}) {
  const viewer = usePortalViewer(portal);
  const { data: monitoring } = useSideQuery(
    api.status.monitors.getAggregateStatus,
    {
      organizationId: portal.org._id,
    }
  );
  useEarlyAction();
  useTrackPages();
  const { org } = portal;
  const hasPicture = org.portal.cover === "image" && org.portal.coverUrl;
  return (
    <div
      className="relative isolate flex min-h-dvh flex-col"
      data-scale="portal"
    >
      <style>{portalLookCss(org)}</style>
      <a
        className="bg-card shadow-floating sr-only z-(--z-sticky) rounded-lg px-4 py-3 focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
        href="#content"
      >
        Skip to the page
      </a>
      <Suspense>
        <FinishAction isSignedIn={viewer.kind === "person"} />
      </Suspense>
      <PortalCover org={org} />
      <PortalHeader
        hasStatusPage={
          monitoring ? monitoring.status !== "no_monitors" : hasStatusPage
        }
        portal={portal}
        viewer={viewer}
      />
      <main
        className={cn(
          "flex flex-1 flex-col outline-none",
          hasPicture && "mt-30 md:mt-46"
        )}
        id="content"
        tabIndex={-1}
      >
        <PageScrollContext value="page">{children}</PageScrollContext>
      </main>
      {org.hideBranding ? null : <PortalFooter />}
      {viewer.kind === "person" && viewer.isTeam && portal.basePath !== "" ? (
        <TeamReturn org={org} />
      ) : null}
    </div>
  );
}

/** Reads the address, which the server does not know while it builds a page. */
function FinishAction({ isSignedIn }: { isSignedIn: boolean }) {
  useFinishAction(isSignedIn);
  return null;
}

/** Everything around the pages of one portal, on any address. */
export function PortalLayout({
  children,
  hasStatusPage,
  likelyPage,
  request,
}: PortalLayoutProps) {
  const state = usePortalState(request);
  if (state.kind === "missing") {
    return <PortalMissing likelyPage={likelyPage} source={request.source} />;
  }
  if (state.kind === "loading") {
    return <PortalSkeleton />;
  }
  if (state.kind === "moved") {
    const requested = "slug" in request.source ? request.source.slug : "";
    return <MovedPortal current={state.currentSlug} requested={requested} />;
  }
  return (
    <>
      {/* The server names the pages of a public portal. This one is private. */}
      {request.org ? null : <title>{pageTitle(state.portal.org.name)}</title>}
      <ReadyPortal hasStatusPage={hasStatusPage} portal={state.portal}>
        {children}
      </ReadyPortal>
    </>
  );
}
