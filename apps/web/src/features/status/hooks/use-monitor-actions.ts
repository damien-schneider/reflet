"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { Monitor } from "@/features/status/lib/health/health-types";
import type { GroupOrderEntry } from "@/features/status/lib/health/monitor-groups";
import { convexErrorMessage } from "@/lib/convex-error-message";

function useReorder(organizationId: Id<"organizations">) {
  return useMutation(api.status.reorder.reorderMonitors).withOptimisticUpdate(
    (store, { groups }) => {
      const current = store.getQuery(api.status.monitors.listMonitors, {
        organizationId,
      });
      if (!current) {
        return;
      }
      const byId = new Map(current.monitors.map((m) => [m._id, m]));
      const monitors = groups.flatMap(({ monitorIds }) =>
        monitorIds.flatMap((id) => byId.get(id) ?? [])
      );
      store.setQuery(
        api.status.monitors.listMonitors,
        { organizationId },
        { ...current, monitors }
      );
    }
  );
}

const orFail = async (action: Promise<unknown>, failure: string) => {
  try {
    await action;
    return true;
  } catch (error) {
    toast.error(convexErrorMessage(error, failure));
    return false;
  }
};

/** Everything a row and a sheet can do to a monitor. Reversible things run at once. */
export function useMonitorActions(organizationId: Id<"organizations">) {
  const update = useMutation(api.status.monitors.updateMonitor);
  const setPaused = useMutation(api.status.monitors.setMonitorPaused);
  const remove = useMutation(api.status.monitors.deleteMonitor);
  const reorder = useReorder(organizationId);

  return {
    remove: (monitor: Monitor) =>
      orFail(
        remove({ monitorId: monitor._id }),
        "Couldn’t delete the monitor. Try again."
      ),
    saveOrder: (groups: GroupOrderEntry[]) =>
      orFail(
        reorder({ groups, organizationId }),
        "Couldn’t save the new order. Try again."
      ),
    setPaused: async (monitor: Monitor, paused: boolean) => {
      const isDone = await orFail(
        setPaused({ monitorId: monitor._id, paused }),
        paused
          ? "Couldn’t pause the checks. Try again."
          : "Couldn’t resume the checks. Try again."
      );
      if (isDone) {
        showUndoToast({
          message: paused
            ? `${monitor.name} is paused`
            : `${monitor.name} is checked again`,
          onUndo: () => setPaused({ monitorId: monitor._id, paused: !paused }),
        });
      }
    },
    setPublic: async (monitor: Monitor, isPublic: boolean) => {
      const isDone = await orFail(
        update({ isPublic, monitorId: monitor._id }),
        "Couldn’t change the public page. Try again."
      );
      if (isDone) {
        showUndoToast({
          message: isPublic
            ? `${monitor.name} is on the public page`
            : `${monitor.name} is off the public page`,
          onUndo: () => update({ isPublic: !isPublic, monitorId: monitor._id }),
        });
      }
    },
  };
}

export type MonitorActions = ReturnType<typeof useMonitorActions>;
