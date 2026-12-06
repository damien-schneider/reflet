"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { MaintenanceList } from "@/features/status/components/maintenance-list";
import { convexErrorMessage } from "@/lib/convex-error-message";

export function ScheduledMaintenances({
  isAdmin,
  organizationId,
}: {
  isAdmin: boolean;
  organizationId: Id<"organizations">;
}) {
  const maintenances = useQuery(api.status.maintenances.listMaintenances, {
    organizationId,
  });
  const cancelMaintenance = useMutation(
    api.status.maintenances.cancelMaintenance
  );

  const handleCancel = async (maintenanceId: Id<"statusMaintenances">) => {
    try {
      await cancelMaintenance({ maintenanceId });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t update the maintenance. Try again.")
      );
    }
  };

  return (
    <MaintenanceList
      maintenances={maintenances ?? []}
      renderAction={
        isAdmin
          ? (maintenance) => {
              const label = maintenance.isActive ? "End now" : "Cancel";
              return (
                <Button
                  aria-label={`${label}: ${maintenance.title}`}
                  className="shrink-0"
                  onClick={() => handleCancel(maintenance._id)}
                  size="sm"
                  variant="surface"
                >
                  {label}
                </Button>
              );
            }
          : undefined
      }
    />
  );
}
