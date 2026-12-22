"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { showUndoToast } from "@/components/state/undo-toast";
import { useInstallKey } from "@/features/in-app/hooks/use-install-key";
import { useProjectContext } from "@/features/project/components/project-context";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** Adds a refused site to the key the install uses. Null when it can't. */
export function useAllowHost(host: string): (() => Promise<void>) | null {
  const { isAdmin, organizationId } = useProjectContext();
  const { apiKey } = useInstallKey({ isAdmin, organizationId });
  const updateKey = useMutation(api.feedback.api_admin.updateApiKeySettings);
  if (!apiKey) {
    return null;
  }
  const { allowedDomains = [], apiKeyId, name } = apiKey;
  const setDomains = (domains: string[]) =>
    updateKey({ allowedDomains: domains, apiKeyId, organizationId });

  return async () => {
    try {
      await setDomains([...allowedDomains, host]);
      showUndoToast({
        message: `${name} answers on ${host}. Reload the page there and try again.`,
        onUndo: () => setDomains(allowedDomains),
      });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t allow the site. Try again.")
      );
    }
  };
}
