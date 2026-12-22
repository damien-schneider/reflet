"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowClockwise, House, Warning } from "@phosphor-icons/react";
import { env } from "@reflet/env/web";
import { ThemeProvider } from "@/lib/theme-provider";

import "./globals.css";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html
      data-skin="refined"
      data-theme="reflet"
      lang="en"
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider>
          <main
            className="flex min-h-svh flex-col items-center justify-center p-8 text-center"
            role="alert"
          >
            <span
              aria-hidden="true"
              className="bg-destructive/10 text-destructive-text flex size-12 items-center justify-center rounded-full"
            >
              <Warning className="size-6" weight="fill" />
            </span>
            <h1 className="text-foreground mt-6 text-2xl font-semibold text-balance">
              Something went wrong
            </h1>
            <p className="text-muted-foreground mt-2 max-w-md text-pretty">
              Reflet couldn’t load. Try again, or go back to the home page.
            </p>

            {env.NODE_ENV === "development" && error.message ? (
              <code className="bg-muted text-muted-foreground mt-4 max-w-lg overflow-auto rounded-md px-4 py-2 text-sm">
                {error.message}
              </code>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <Button onClick={reset} tone="primary" variant="solid">
                <ArrowClockwise
                  aria-hidden="true"
                  className="size-4"
                  data-icon="inline-start"
                />
                Try again
              </Button>
              <ButtonLink href="/" variant="ghost">
                <House
                  aria-hidden="true"
                  className="size-4"
                  data-icon="inline-start"
                />
                Go home
              </ButtonLink>
            </div>

            {error.digest ? (
              <p className="text-caption text-muted-foreground mt-4">
                Error reference:{" "}
                <span className="font-mono select-all">{error.digest}</span>
              </p>
            ) : null}
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
