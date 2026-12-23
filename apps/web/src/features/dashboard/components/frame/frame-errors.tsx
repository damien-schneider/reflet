"use client";

import DashboardError from "@app/(app)/dashboard/error";
import type { ErrorInfo } from "next/error";
import { catchError } from "next/error";
import { FallbackNavigation } from "@/features/dashboard/components/frame/fallback-navigation";
import { FrameContent } from "@/features/dashboard/components/frame/frame-content";
import { pageTitle } from "@/lib/page-title";

/** The page that would have named the tab is gone. */
function PageFailed(failure: ErrorInfo) {
  return (
    <>
      <title>{pageTitle("Something went wrong")}</title>
      <DashboardError {...failure} />
    </>
  );
}

function FrameError({ pathname }: { pathname: string }, failure: ErrorInfo) {
  return (
    <>
      <FallbackNavigation pathname={pathname} />
      <FrameContent>
        <PageFailed {...failure} />
      </FrameContent>
    </>
  );
}

/** The frame itself failed: a way to every page stays, without live data. */
export const FrameBoundary = catchError(FrameError);

/** One page failed: everything around it goes on. */
export const PageBoundary = catchError((_props: object, failure: ErrorInfo) => (
  <PageFailed {...failure} />
));
