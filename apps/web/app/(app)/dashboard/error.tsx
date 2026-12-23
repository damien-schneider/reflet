"use client";

import type { ErrorInfo } from "next/error";
import { ErrorPage } from "@/components/ui/error-page";

export default function DashboardError({ error, retry }: ErrorInfo) {
  return (
    <ErrorPage
      className="min-h-[70dvh] flex-1"
      description="This page didn’t load. Try again, or open another page from the menu."
      error={error}
      homeHref="/dashboard"
      homeLabel="Back to the dashboard"
      onRetry={retry}
    />
  );
}
