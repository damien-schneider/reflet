"use client";

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@ctrl-ui/react/ui/alert";
import { Button } from "@ctrl-ui/react/ui/button";
import { Warning, X } from "@phosphor-icons/react";

interface WebhookCleanupNoticeProps {
  error: string;
  isAdmin: boolean;
  onDismiss: () => void;
}

/** Shown after a repository switch when GitHub refused to delete Reflet's old webhook. */
export function WebhookCleanupNotice({
  error,
  isAdmin,
  onDismiss,
}: WebhookCleanupNoticeProps) {
  return (
    <Alert>
      <Warning aria-hidden="true" />
      <AlertTitle>A webhook is left on your previous repository</AlertTitle>
      <AlertDescription>
        <p className="text-pretty">{error}</p>
      </AlertDescription>
      {isAdmin ? (
        <AlertAction>
          <Button iconOnly onClick={onDismiss} size="xs" variant="ghost">
            <X aria-hidden="true" className="size-4" />
            <span className="sr-only">Dismiss</span>
          </Button>
        </AlertAction>
      ) : null}
    </Alert>
  );
}
