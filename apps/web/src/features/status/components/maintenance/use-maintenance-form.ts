"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { useAudience } from "@/features/status/hooks/use-audience";
import {
  existingServices,
  isPickGone,
  isTeamOnly,
} from "@/features/status/lib/health/audience-words";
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
import { useKeptEdits } from "@/hooks/use-kept-edits";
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
  return async (
    { draft, opened }: Record<"draft" | "opened", MaintenanceDraft>,
    notifySubscribers: boolean
  ) => {
    if (maintenance) {
      await update({
        ...maintenanceChanges(opened, draft),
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

/** What was changed is still there after a stray click. The rest is as it is now. */
function useKeptChanges({
  maintenance,
  monitors,
  scope,
}: MaintenanceFormOptions) {
  const [blank] = useState(() => newMaintenanceDraft(Date.now()));
  const live = maintenance ? draftFromMaintenance(maintenance) : blank;
  /** A service can be deleted after it was picked, and a start can pass. */
  const possible = (draft: MaintenanceDraft): MaintenanceDraft => ({
    ...draft,
    affected: existingServices(monitors, draft.affected),
    startsAt: maintenance?.isActive ? live.startsAt : draft.startsAt,
  });
  const { change, discard, opened, values } = useKeptEdits(
    maintenanceDraftsAtom,
    { id: maintenance?._id ?? scope.organizationId, live: possible(live) }
  );
  return {
    change,
    draft: possible(values),
    forget: discard,
    isPickGone: isPickGone(monitors, values.affected),
    opened: possible(opened),
  };
}

export function useMaintenanceForm(options: MaintenanceFormOptions) {
  const { monitors, scope } = options;
  const save = useSaveMaintenance(options);
  const { change, draft, forget, isPickGone, opened } = useKeptChanges(options);
  const [notifies, setNotifies] = useState(false);
  const audience = useAudience(scope, !isTeamOnly(monitors, draft.affected));

  return {
    // Channels hear about incidents only, never about planned work.
    audience: { ...audience, channels: [] },
    change,
    draft,
    forget,
    isPickGone,
    notifies,
    problems: maintenanceProblems(draft),
    saveDraft: async () => {
      await save({ draft, opened }, notifies);
      forget();
    },
    setNotifies,
  };
}

export type MaintenanceForm = ReturnType<typeof useMaintenanceForm>;
