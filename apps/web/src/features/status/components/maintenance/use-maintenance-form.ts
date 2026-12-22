"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { useAudience } from "@/features/status/hooks/use-audience";
import { isTeamOnly } from "@/features/status/lib/health/audience-words";
import type {
  HealthScope,
  Maintenance,
  Monitor,
} from "@/features/status/lib/health/health-types";
import type { MaintenanceDraft } from "@/features/status/lib/health/maintenance-draft";
import {
  draftFromMaintenance,
  fromLocalInput,
  maintenanceChanges,
  newMaintenanceDraft,
  windowProblem,
} from "@/features/status/lib/health/maintenance-draft";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

interface MaintenanceFormOptions {
  /** Set when an existing window is edited. */
  maintenance?: Maintenance;
  monitors: readonly Monitor[];
  onDone: () => void;
  scope: HealthScope;
}

function useSaveMaintenance({ maintenance, scope }: MaintenanceFormOptions) {
  const schedule = useMutation(api.status.maintenances.scheduleMaintenance);
  const update = useMutation(api.status.maintenances.updateMaintenance);
  return async (draft: MaintenanceDraft, notifySubscribers: boolean) => {
    if (maintenance) {
      await update({
        ...maintenanceChanges(maintenance, draft),
        maintenanceId: maintenance._id,
        notifySubscribers,
      });
      return;
    }
    const startsAt = fromLocalInput(draft.startsAt);
    const endsAt = fromLocalInput(draft.endsAt);
    if (startsAt !== null && endsAt !== null) {
      await schedule({
        affectedMonitorIds: [...draft.affected],
        endsAt,
        message: draft.message.trim() || undefined,
        organizationId: scope.organizationId,
        startsAt,
        title: draft.title.trim(),
      });
    }
  };
}

export function useMaintenanceForm(options: MaintenanceFormOptions) {
  const { maintenance, monitors, onDone, scope } = options;
  const save = useSaveMaintenance(options);
  const [draft, setDraft] = useState(() =>
    maintenance
      ? draftFromMaintenance(maintenance)
      : newMaintenanceDraft(Date.now())
  );
  const [notifies, setNotifies] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const audience = useAudience(scope, !isTeamOnly(monitors, draft.affected));
  const problem = windowProblem(draft);
  const canSubmit = draft.title.trim() !== "" && problem === null;

  const submit = () => {
    if (!canSubmit || isPending) {
      return;
    }
    withPending(setIsPending, async () => {
      try {
        await save(draft, notifies);
        onDone();
      } catch (failure) {
        setError(
          convexErrorMessage(
            failure,
            "Couldn’t save the maintenance. Your changes are still here. Try again."
          )
        );
      }
    });
  };

  return {
    // Channels hear about incidents only, never about planned work.
    audience: { ...audience, channels: [] },
    canSubmit,
    change: (change: Partial<MaintenanceDraft>) =>
      setDraft((current) => ({ ...current, ...change })),
    draft,
    error,
    isPending,
    notifies,
    problem,
    setNotifies,
    submit,
  };
}

export type MaintenanceForm = ReturnType<typeof useMaintenanceForm>;
