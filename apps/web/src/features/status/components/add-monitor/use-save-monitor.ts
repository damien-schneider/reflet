"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import type { MonitorDraft } from "@/features/status/lib/health/monitor-draft";
import {
  monitorChanges,
  newMonitorFromDraft,
} from "@/features/status/lib/health/monitor-draft";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

/** Stores what the form says, also what was changed while that was on its way. */
export function useSaveMonitor(organizationId: Id<"organizations">) {
  const createMonitor = useMutation(api.status.monitors.createMonitor);
  const updateMonitor = useMutation(api.status.monitors.updateMonitor);
  const [isSaving, setIsSaving] = useState(false);

  const create = async (draft: MonitorDraft) => {
    try {
      return await createMonitor({
        ...newMonitorFromDraft(draft),
        organizationId,
      });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t add the monitor. Try again.")
      );
      return null;
    }
  };

  const follow = async (
    monitorId: Id<"statusMonitors">,
    changes: ReturnType<typeof monitorChanges>
  ) => {
    if (Object.keys(changes).length === 0) {
      return;
    }
    try {
      await updateMonitor({ ...changes, monitorId });
    } catch (error) {
      toast.error(
        convexErrorMessage(
          error,
          "Couldn’t save your last change to the monitor. Try again."
        )
      );
    }
  };

  /** Whether the monitor is there now. */
  const save = (readDraft: () => MonitorDraft): Promise<boolean> =>
    withPending(setIsSaving, async () => {
      const sent = readDraft();
      const monitorId = await create(sent);
      if (monitorId === null) {
        return false;
      }
      await follow(monitorId, monitorChanges(sent, readDraft()));
      return true;
    });

  return { isSaving, save };
}
