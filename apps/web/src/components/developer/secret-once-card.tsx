"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { Key } from "@phosphor-icons/react";
import { useId } from "react";
import { CopyButton } from "@/components/copy-button";
import { takeFocus } from "@/lib/take-focus";

interface SecretOnceCardProps {
  /** Layout only. */
  className?: string;
  /** Where it goes, e.g. "Put it in REFLET_SECRET_KEY on your server." */
  hint?: React.ReactNode;
  onDismiss: () => void;
  secret: string;
  /** What to do, e.g. "Save the secret key for Staging now". */
  title: string;
}

/**
 * A secret the server shows a single time, until the reader says it is safe.
 * Focus goes to it, so nobody misses it behind the dialog that made it.
 */
export function SecretOnceCard({
  className,
  hint = "Store it on your server, never in the browser or the repository.",
  onDismiss,
  secret,
  title,
}: SecretOnceCardProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "bg-card shadow-raised flex flex-wrap items-start gap-x-3 gap-y-3.5 rounded-xl px-5 py-4.5",
        className
      )}
      ref={takeFocus}
      tabIndex={-1}
    >
      <div className="flex min-w-0 flex-1 basis-60 items-start gap-3">
        <Key
          aria-hidden="true"
          className="text-warning-text mt-0.5 size-4.5 shrink-0"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Heading id={titleId} level={2} size="body" weight="semibold">
            {title}
          </Heading>
          <Text as="p" className="text-pretty" size="label" tone="muted">
            You won’t see it again. {hint}
          </Text>
        </div>
      </div>
      <Button
        className="max-sm:order-last max-sm:ms-auto"
        onClick={onDismiss}
        variant="ghost"
      >
        I saved it
      </Button>
      <div className="bg-well flex w-full items-center gap-3 rounded-lg p-1.5 ps-4">
        <div className="min-w-0 flex-1 py-1">
          <Text
            as="code"
            className="block wrap-anywhere select-all"
            mono
            size="label"
          >
            {secret}
          </Text>
        </div>
        <CopyButton
          label="Copy secret"
          text="Copy"
          value={secret}
          variant="surface"
        />
      </div>
    </section>
  );
}
