"use client";

import type { ErrorInfo } from "next/error";
import { ErrorPage } from "@/components/ui/error-page";

export default function PortalError({ error, retry }: ErrorInfo) {
  return (
    <ErrorPage
      description="Check your connection and try again. If it keeps happening, come back in a few minutes."
      error={error}
      onRetry={retry}
    />
  );
}
