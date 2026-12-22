"use client";

import { ErrorPage } from "@/components/ui/error-page";

interface ErrorProps {
  error: unknown;
  retry: () => void;
}

export default function DashboardError({ error, retry }: ErrorProps) {
  return (
    <ErrorPage
      className="min-h-[70dvh] flex-1"
      description="This page didn’t load. Try again, or open another page from the menu."
      error={error instanceof Error ? error : undefined}
      homeHref="/dashboard"
      homeLabel="Back to the dashboard"
      onRetry={retry}
    />
  );
}
