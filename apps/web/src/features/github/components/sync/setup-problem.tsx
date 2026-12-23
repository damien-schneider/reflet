"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Notice } from "@/components/state/notice";
import { useGitHubConnect } from "@/features/github/hooks/use-github-connect";
import type { WebhookSetupError } from "@/features/github/lib/github-settings-errors";

/** GitHub did not agree to tell Reflet about new releases. */
export function SetupProblem({ error }: { error: WebhookSetupError }) {
  const connect = useGitHubConnect();
  return (
    <Notice
      action={
        error.canReconnect && connect.href ? (
          <ButtonLink
            href={connect.href}
            onClick={connect.track}
            variant="surface"
          >
            Reconnect GitHub
          </ButtonLink>
        ) : undefined
      }
      tone="error"
    >
      {error.message}
    </Notice>
  );
}
