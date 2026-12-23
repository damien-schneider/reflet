"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import type { PreferenceKey } from "@/features/account/lib/notification-options";

/** What this account wants to hear about. A switch moves before the server answers. */
export function usePreferences() {
  const preferences = useQuery(api.notifications.preferences.getPreferences);
  const update = useMutation(
    api.notifications.preferences.updatePreferences
  ).withOptimisticUpdate((store, patch) => {
    const current = store.getQuery(
      api.notifications.preferences.getPreferences
    );
    if (current) {
      store.setQuery(
        api.notifications.preferences.getPreferences,
        {},
        { ...current, ...patch }
      );
    }
  });

  const setPreference = async (key: PreferenceKey, isOn: boolean) => {
    try {
      await update({ [key]: isOn });
    } catch {
      toast.error("Couldn’t save that preference. Try again.");
    }
  };

  return { preferences, setPreference, update };
}
