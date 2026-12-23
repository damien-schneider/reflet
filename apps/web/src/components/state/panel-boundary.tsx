"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { ErrorInfo } from "next/error";
import { catchError } from "next/error";

interface PanelBoundaryProps {
  /** What is missing, as the start of a sentence: "Your notifications". */
  subject: string;
}

function PanelFailure({ subject }: PanelBoundaryProps, { reset }: ErrorInfo) {
  return (
    <div className="flex flex-col items-start gap-3 p-4.5" role="alert">
      <Text as="p" className="text-pretty" size="label" tone="muted">
        {subject} didn’t load.
      </Text>
      <Button
        className="pointer-coarse:min-h-11"
        onClick={reset}
        size="sm"
        variant="surface"
      >
        Try again
      </Button>
    </div>
  );
}

/**
 * Around what opens over a page or beside it. When it fails, it says so in its
 * own place, and the page behind it stays.
 */
export const PanelBoundary = catchError(PanelFailure);
