"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { WarningCircleIcon } from "@phosphor-icons/react";
import { env } from "@reflet/env/web";
import Link from "next/link";
import { EmptyState } from "@/components/state/empty-state";

interface ErrorPageProps {
  /** Layout only, e.g. "min-h-dvh". */
  className?: string;
  description?: string;
  /** Whatever was thrown. */
  error?: unknown;
  homeHref?: string;
  homeLabel?: string;
  onRetry?: () => void;
  title?: string;
}

const isDevelopment = env.NODE_ENV === "development";

const digestOf = (error: unknown): string | null =>
  error instanceof Error &&
  "digest" in error &&
  typeof error.digest === "string"
    ? error.digest
    : null;

/** A page that failed: what happened, a way to try again and a way out. */
export function ErrorPage({
  className = "min-h-[50vh]",
  description = "This page didn’t load. Try again, or go back to the home page.",
  error,
  homeHref = "/",
  homeLabel = "Go home",
  onRetry,
  title = "Something went wrong",
}: ErrorPageProps) {
  const digest = digestOf(error);
  return (
    <div className="flex flex-1 flex-col" role="alert">
      <EmptyState
        className={className}
        description={description}
        headingLevel={1}
        icon={<WarningCircleIcon aria-hidden="true" />}
        title={title}
      >
        <div className="flex flex-wrap items-center justify-center gap-2">
          {onRetry ? (
            <Button onClick={onRetry} variant="solid">
              Try again
            </Button>
          ) : null}
          <ButtonLink
            render={<Link href={homeHref} />}
            variant={onRetry ? "ghost" : "surface"}
          >
            {homeLabel}
          </ButtonLink>
        </div>
        {isDevelopment && error instanceof Error ? (
          <Text as="p" className="wrap-anywhere" size="caption" tone="muted">
            <code>{error.message}</code>
          </Text>
        ) : null}
        {digest ? (
          <Text as="p" size="caption" tone="muted">
            Error reference: <code className="select-all">{digest}</code>
          </Text>
        ) : null}
      </EmptyState>
    </div>
  );
}
