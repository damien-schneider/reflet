"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { DotsThree, PencilSimple, Stop, Trash } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { SectionHead } from "@/components/page/section/section-head";
import { affectedWords } from "@/components/status/incident/incident-format";
import { formatUtcRange } from "@/components/status/uptime/uptime-format";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { MaintenanceDialog } from "@/features/status/components/maintenance/maintenance-dialog";
import type {
  HealthScope,
  Maintenance,
  Monitor,
} from "@/features/status/lib/health/health-types";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface MaintenanceSectionProps {
  monitors: readonly Monitor[];
  scope: HealthScope;
}

function MaintenanceMenu({
  maintenance,
  monitors,
  scope,
}: MaintenanceSectionProps & { maintenance: Maintenance }) {
  const cancel = useMutation(api.status.maintenances.cancelMaintenance);
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const { isActive, title } = maintenance;

  const end = async () => {
    try {
      await cancel({ maintenanceId: maintenance._id });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t change the maintenance. Try again.")
      );
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${title}`}
          iconOnly
          size="xs"
          variant="ghost"
        >
          <DotsThree aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setIsEditing(true)}>
            <PencilSimple aria-hidden="true" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setIsConfirming(true)} tone="danger">
            {isActive ? (
              <Stop aria-hidden="true" />
            ) : (
              <Trash aria-hidden="true" />
            )}
            {isActive ? "End now" : "Cancel maintenance"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <MaintenanceDialog
        maintenance={maintenance}
        monitors={monitors}
        onOpenChange={setIsEditing}
        open={isEditing}
        scope={scope}
      />
      <DestructiveConfirmDialog
        confirmLabel={isActive ? "End now" : "Cancel maintenance"}
        description={
          isActive
            ? "Checks count again from now on. Reflet doesn’t email followers about it."
            : "It leaves the public page. Reflet doesn’t email followers about it, so tell them if they were expecting it."
        }
        onConfirm={end}
        onOpenChange={setIsConfirming}
        open={isConfirming}
        title={isActive ? `End ${title} now?` : `Cancel ${title}?`}
      />
    </>
  );
}

function MaintenanceItem({
  maintenance,
  monitors,
  scope,
}: MaintenanceSectionProps & { maintenance: Maintenance }) {
  return (
    <li className="group/window flex flex-col gap-0.75">
      <div className="flex items-start gap-2">
        <Text
          as="p"
          className="min-w-0 flex-1 [overflow-wrap:anywhere]"
          weight="medium"
        >
          {maintenance.title}
        </Text>
        {scope.isAdmin ? (
          <span className="-my-0.5 shrink-0 opacity-0 transition-opacity duration-150 group-focus-within/window:opacity-100 group-hover/window:opacity-100 has-[[aria-expanded=true]]:opacity-100 pointer-coarse:opacity-100">
            <MaintenanceMenu
              maintenance={maintenance}
              monitors={monitors}
              scope={scope}
            />
          </span>
        ) : null}
      </div>
      <Text as="p" numeric size="label" tone="muted">
        {maintenance.isActive ? "Running now. " : null}
        {formatUtcRange(maintenance.startsAt, maintenance.endsAt)}
      </Text>
      <Text as="p" size="label" tone="muted">
        {affectedWords(maintenance.affectedMonitors)}
      </Text>
    </li>
  );
}

export function MaintenanceSection({
  monitors,
  scope,
}: MaintenanceSectionProps) {
  const [isScheduling, setIsScheduling] = useState(false);
  const maintenances = useQuery(api.status.maintenances.listMaintenances, {
    organizationId: scope.organizationId,
  });
  return (
    <section aria-labelledby="maintenance" className="flex flex-col gap-2">
      <SectionHead
        actions={
          scope.isAdmin ? (
            <Button
              aria-label="Add scheduled maintenance"
              className="[--cui-button-padding-inline:0px]"
              onClick={() => setIsScheduling(true)}
              variant="quiet"
            >
              Add
            </Button>
          ) : null
        }
        id="maintenance"
        title="Scheduled maintenance"
      />
      {maintenances && maintenances.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {maintenances.map((maintenance) => (
            <MaintenanceItem
              key={maintenance._id}
              maintenance={maintenance}
              monitors={monitors}
              scope={scope}
            />
          ))}
        </ul>
      ) : (
        <Text as="p" className="min-h-lh" size="label" tone="muted">
          {maintenances ? "Nothing is scheduled." : null}
        </Text>
      )}
      <MaintenanceDialog
        monitors={monitors}
        onOpenChange={setIsScheduling}
        open={isScheduling}
        scope={scope}
      />
    </section>
  );
}
