"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { EmptyState } from "@/components/state/empty-state";

interface ErrorPageProps {
  /** Layout only, e.g. "min-h-dvh". */
  className?: string;
  description?: string;
  error?: (Error & { digest?: string }) | null;
  homeHref?: string;
  homeLabel?: string;
  onRetry?: () => void;
  /** The message itself, for whoever is working on the page. */
  showError?: boolean;
  title?: string;
}

/** A page that failed: what happened, a way to try again and a way out. */
export function ErrorPage({
  className = "min-h-[50vh]",
  description = "This page didn’t load. Try again, or go back to the home page.",
  error,
  homeHref = "/",
  homeLabel = "Go home",
  onRetry,
  showError = false,
  title = "Something went wrong",
}: ErrorPageProps) {
  return (
    <div className="flex flex-1 flex-col" role="alert">
      <EmptyState
        className={className}
        description={description}
        headingLevel={1}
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
        {showError && error?.message ? (
          <Text as="p" className="wrap-anywhere" size="caption" tone="muted">
            <code>{error.message}</code>
          </Text>
        ) : null}
        {error?.digest ? (
          <Text as="p" size="caption" tone="muted">
            Error reference: <code className="select-all">{error.digest}</code>
          </Text>
        ) : null}
      </EmptyState>
    </div>
  );
}
