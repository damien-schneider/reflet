"use client";

import type { ErrorInfo } from "next/error";
import { ErrorPage } from "@/components/ui/error-page";

export default function RootError({ error, retry }: ErrorInfo) {
  return <ErrorPage error={error} onRetry={retry} />;
}
