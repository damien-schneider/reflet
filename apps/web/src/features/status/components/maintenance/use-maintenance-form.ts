"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { useAudience } from "@/features/status/hooks/use-audience";
import { useKeptDraft } from "@/features/status/hooks/use-kept-draft";
import { isTeamOnly } from "@/features/status/lib/health/audience-words";
import type {
  HealthScope,
  Maintenance,
  Monitor,
} from "@/features/status/lib/health/health-types";
import {
  draftFromMaintenance,
  maintenanceChanges,
  maintenanceProblems,
  newMaintenanceDraft,
} from "@/features/status/lib/health/maintenance-draft";
import { momentOf } from "@/lib/day-time";
import type { MaintenanceDraft } from "@/store/status-drafts";
import { maintenanceDraftsAtom } from "@/store/status-drafts";

interface MaintenanceFormOptions {
  /** Set when an existing window is edited. */
  maintenance?: Maintenance;
  monitors: readonly Monitor[];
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
    const startsAt = momentOf(draft.startsAt);
    const endsAt = momentOf(draft.endsAt);
    if (startsAt !== null && endsAt !== null) {
      await schedule({
        affectedMonitorIds: draft.affected,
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
  const { maintenance, monitors, scope } = options;
  const save = useSaveMaintenance(options);
  const { change, draft, forget } = useKeptDraft({
    draftsAtom: maintenanceDraftsAtom,
    id: maintenance?._id ?? scope.organizationId,
    start: () =>
      maintenance
        ? draftFromMaintenance(maintenance)
        : newMaintenanceDraft(Date.now()),
  });
  const [notifies, setNotifies] = useState(false);
  const audience = useAudience(scope, !isTeamOnly(monitors, draft.affected));

  return {
    // Channels hear about incidents only, never about planned work.
    audience: { ...audience, channels: [] },
    change,
    draft,
    forget,
    notifies,
    problems: maintenanceProblems(draft),
    saveDraft: async () => {
      await save(draft, notifies);
      forget();
    },
    setNotifies,
  };
}

export type MaintenanceForm = ReturnType<typeof useMaintenanceForm>;
