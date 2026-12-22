"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useAction, useMutation } from "convex/react";
import { useState } from "react";
import type { WebhookSetupError } from "@/features/github/lib/github-settings-errors";
import {
  runOrToast,
  toWebhookSetupError,
} from "@/features/github/lib/github-settings-errors";

interface ReleaseSyncInput {
  hasWebhook: boolean;
  organizationId: Id<"organizations">;
}

/** Reading releases once, and hearing about new ones. */
export function useReleaseSync({
  hasWebhook,
  organizationId,
}: ReleaseSyncInput) {
  const trigger = useMutation(api.changelog.actions.triggerGithubSync);
  const toggle = useMutation(api.integrations.github.mutations.toggleAutoSync);
  const setupWebhook = useAction(
    api.integrations.github.client_actions.setupWebhook
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [isTurningOn, setIsTurningOn] = useState(false);
  const [setupError, setSetupError] = useState<WebhookSetupError | null>(null);

  /** New releases only arrive once GitHub knows where to send them. */
  const ensureWebhook = async (): Promise<boolean> => {
    if (hasWebhook) {
      return true;
    }
    try {
      await setupWebhook({ organizationId });
      return true;
    } catch (error) {
      setSetupError(toWebhookSetupError(error));
      return false;
    }
  };

  /** True when it is the way you asked for. */
  const setAutomatic = async (enabled: boolean): Promise<boolean> => {
    setSetupError(null);
    setIsTurningOn(enabled);
    const isChanged =
      (!enabled || (await ensureWebhook())) &&
      (await runOrToast(
        () => toggle({ enabled, organizationId }),
        "Couldn’t change how releases come in. Try again."
      ));
    setIsTurningOn(false);
    return isChanged;
  };

  const syncNow = async () => {
    setIsSyncing(true);
    await runOrToast(
      () => trigger({ organizationId }),
      "Couldn’t read the releases from GitHub. Try again."
    );
    setIsSyncing(false);
  };

  return { isSyncing, isTurningOn, setAutomatic, setupError, syncNow };
}
