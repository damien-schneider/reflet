"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Warning } from "@phosphor-icons/react";

import { CopyButton } from "@/components/copy-button";

interface SecretOnceBannerProps {
  onDismiss: () => void;
  secret: string;
  title: string;
}

export function SecretOnceBanner({
  onDismiss,
  secret,
  title,
}: SecretOnceBannerProps) {
  return (
    <div className="border-border bg-warning-subtle rounded-lg border p-4">
      <div className="flex items-start gap-3">
        <Warning
          aria-hidden="true"
          className="text-warning-text mt-0.5 size-5 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-warning-text font-medium">{title}</h2>
          <p className="text-muted-foreground mt-1 text-sm text-pretty">
            Copy it now. You won’t be able to see it again.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <code className="bg-background min-w-0 flex-1 overflow-x-auto rounded px-3 py-2 font-mono text-sm select-all">
              {secret}
            </code>
            <CopyButton
              label="Copy secret"
              size="md"
              value={secret}
              variant="surface"
            />
          </div>
          <Button
            className="mt-3"
            onClick={onDismiss}
            size="xs"
            variant="ghost"
          >
            I’ve saved it
          </Button>
        </div>
      </div>
    </div>
  );
}
