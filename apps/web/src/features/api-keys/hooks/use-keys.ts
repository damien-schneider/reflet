"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { WorkspaceKey } from "@/features/api-keys/lib/key-facts";
import { convexErrorMessage } from "@/lib/convex-error-message";

export interface FreshSecret {
  apiKeyId: WorkspaceKey["apiKeyId"];
  /** The key it belongs to, by name. */
  name: string;
  secret: string;
}

export interface NewKey {
  allowedDomains?: string[];
  name: string;
}

type SettingChange = Partial<Pick<WorkspaceKey, "allowedDomains" | "isActive">>;

const reportFailure = (error: unknown, fallback: string) =>
  toast.error(convexErrorMessage(error, fallback));

/** On, off and the sites of a key. Each change runs at once, with an undo. */
function useKeySettings(organizationId: Id<"organizations">) {
  const updateSettings = useMutation(
    api.feedback.api_admin.updateApiKeySettings
  );

  const change = async (
    { apiKeyId }: WorkspaceKey,
    {
      message,
      next,
      previous,
    }: { message: string; next: SettingChange; previous: SettingChange }
  ) => {
    const apply = (settings: SettingChange) =>
      updateSettings({ ...settings, apiKeyId, organizationId });
    try {
      await apply(next);
      showUndoToast({ message, onUndo: () => apply(previous) });
    } catch (error) {
      reportFailure(error, "Couldn’t change the key. Try again.");
    }
  };

  const setActive = (key: WorkspaceKey, isActive: boolean) =>
    change(key, {
      message: isActive
        ? `${key.name} answers again`
        : `${key.name} is off and refuses every request`,
      next: { isActive },
      previous: { isActive: key.isActive },
    });

  const setDomains = (key: WorkspaceKey, allowedDomains: string[]) =>
    change(key, {
      message:
        allowedDomains.length > 0
          ? `${key.name} answers on ${allowedDomains.join(", ")}`
          : `${key.name} answers on any site`,
      next: { allowedDomains },
      previous: { allowedDomains: key.allowedDomains ?? [] },
    });

  return { setActive, setDomains };
}

/** Everything a person can do to a key. */
export function useKeys(organizationId: Id<"organizations">) {
  const generate = useMutation(api.feedback.api_admin.generateApiKeys);
  const regenerateSecret = useMutation(
    api.feedback.api_admin.regenerateSecretKey
  );
  const deleteKey = useMutation(api.feedback.api_admin.deleteApiKey);
  const settings = useKeySettings(organizationId);
  const [freshSecret, setFreshSecret] = useState<FreshSecret | null>(null);

  const create = async (newKey: NewKey) => {
    const { apiKeyId, secretKey } = await generate({
      ...newKey,
      organizationId,
      source: "dashboard",
    });
    setFreshSecret({ apiKeyId, name: newKey.name, secret: secretKey });
  };

  const regenerate = async ({ apiKeyId, name }: WorkspaceKey) => {
    try {
      const { secretKey } = await regenerateSecret({
        apiKeyId,
        organizationId,
      });
      setFreshSecret({ apiKeyId, name, secret: secretKey });
    } catch (error) {
      reportFailure(error, "Couldn’t regenerate the secret key. Try again.");
    }
  };

  const remove = async ({ apiKeyId, name }: WorkspaceKey) => {
    try {
      await deleteKey({ apiKeyId, organizationId });
      setFreshSecret((fresh) => (fresh?.apiKeyId === apiKeyId ? null : fresh));
      toast.success(`“${name}” is deleted`);
    } catch (error) {
      reportFailure(error, "Couldn’t delete the key. Try again.");
    }
  };

  return {
    ...settings,
    create,
    dismissSecret: () => setFreshSecret(null),
    freshSecret,
    regenerate,
    remove,
  };
}

export type KeyActions = ReturnType<typeof useKeys>;
