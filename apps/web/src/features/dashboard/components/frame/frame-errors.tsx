"use client";

import DashboardError from "@app/(app)/dashboard/error";
import type { ErrorInfo } from "next/error";
import { catchError } from "next/error";
import { FallbackNavigation } from "@/features/dashboard/components/frame/fallback-navigation";
import { FrameContent } from "@/features/dashboard/components/frame/frame-content";

function FrameError(
  { pathname }: { pathname: string },
  { error, retry }: ErrorInfo
) {
  return (
    <>
      <FallbackNavigation pathname={pathname} />
      <FrameContent>
        <DashboardError error={error} retry={retry} />
      </FrameContent>
    </>
  );
}

/** The frame itself failed: a way to every page stays, without live data. */
export const FrameBoundary = catchError(FrameError);

/** One page failed: everything around it goes on. */
export const PageBoundary = catchError(
  (_props: object, { error, retry }: ErrorInfo) => (
    <DashboardError error={error} retry={retry} />
  )
);
