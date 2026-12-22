"use client";

import type { ErrorInfo } from "next/error";
import { ErrorPage } from "@/components/ui/error-page";
import { ThemeProvider } from "@/lib/theme-provider";

import "./globals.css";

/** Stands in for the whole document when even the root layout failed. */
export default function GlobalError({ error, retry }: ErrorInfo) {
  return (
    <html
      data-skin="refined"
      data-theme="reflet"
      lang="en"
      suppressHydrationWarning
    >
      <body>
        <title>Something went wrong | Reflet</title>
        <ThemeProvider>
          <main>
            <ErrorPage
              className="min-h-dvh"
              description="Reflet couldn’t load. Try again, or go back to the home page."
              error={error}
              onRetry={retry}
            />
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
