"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@ctrl-ui/react/ui/empty";
import {
  PageActions,
  PageBody,
  PageHeader,
  PageLayout,
  PageTitle,
} from "@ctrl-ui/react/ui/page-layout";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { ArrowSquareOut, Pulse, Warning, Wrench } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { use, useState } from "react";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";
import type { NewMonitor } from "@/features/status/components/add-monitor-input";
import { AddMonitorInput } from "@/features/status/components/add-monitor-input";
import { AlertChannels } from "@/features/status/components/alert-channels";
import { IncidentComposer } from "@/features/status/components/incident-composer";
import { MaintenanceComposer } from "@/features/status/components/maintenance-composer";
import { ScheduledMaintenances } from "@/features/status/components/scheduled-maintenances";
import {
  ActiveIncidents,
  MonitorGroups,
  OverallStatusBanner,
} from "./status-dashboard-sections";

type MonitorList = FunctionReturnType<typeof api.status.monitors.listMonitors>;

type Composer = "incident" | "maintenance";

/** Present only for admins: everyone else on the team reads the dashboard. */
type AddMonitor = ((monitor: NewMonitor) => Promise<void>) | undefined;

interface DashboardScope {
  isAdmin: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
}

const SKELETON_MONITOR_KEYS = ["first", "second", "third"] as const;

function StatusDashboardSkeleton() {
  return (
    <PageLayout width="content">
      <PageHeader>
        <PageTitle>Status</PageTitle>
      </PageHeader>
      <PageBody>
        <div aria-busy className="space-y-6">
          <Skeleton className="h-14 w-full" shape="panel" />
          {SKELETON_MONITOR_KEYS.map((key) => (
            <div className="space-y-3" key={key}>
              <Skeleton className="h-18 w-full" shape="panel" />
              <Skeleton className="h-36 w-full" shape="panel" />
            </div>
          ))}
        </div>
      </PageBody>
    </PageLayout>
  );
}

export default function StatusDashboardPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = use(params);
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });

  if (org === null) {
    return <OrgNotFound />;
  }

  if (org === undefined) {
    return <StatusDashboardSkeleton />;
  }

  return (
    <StatusDashboard
      scope={{
        isAdmin: org.role === "admin" || org.role === "owner",
        organizationId: org._id,
        orgSlug,
      }}
    />
  );
}

function StatusDashboard({ scope }: { scope: DashboardScope }) {
  const monitorList = useQuery(api.status.monitors.listMonitors, {
    organizationId: scope.organizationId,
  });
  const createMonitor = useMutation(api.status.monitors.createMonitor);

  if (monitorList === undefined) {
    return <StatusDashboardSkeleton />;
  }

  const onAddMonitor: AddMonitor = scope.isAdmin
    ? async (monitor) => {
        await createMonitor({
          ...monitor,
          organizationId: scope.organizationId,
        });
      }
    : undefined;

  if (monitorList.monitors.length === 0) {
    return <NoMonitorsState onAddMonitor={onAddMonitor} />;
  }

  return (
    <MonitorsDashboard
      monitorList={monitorList}
      onAddMonitor={onAddMonitor}
      scope={scope}
    />
  );
}

function NoMonitorsState({ onAddMonitor }: { onAddMonitor: AddMonitor }) {
  return (
    <PageLayout width="content">
      <PageHeader>
        <PageTitle>Status</PageTitle>
      </PageHeader>
      <PageBody>
        <Empty>
          <EmptyHeader>
            <EmptyMedia>
              <Pulse aria-hidden className="size-6" />
            </EmptyMedia>
            <EmptyTitle>No monitors yet</EmptyTitle>
            <EmptyDescription>
              {onAddMonitor
                ? "Add a URL and we’ll check it around the clock, then publish its uptime on your status page."
                : "Monitors check your services around the clock and publish their uptime on your status page. Ask an admin to add one."}
            </EmptyDescription>
          </EmptyHeader>
          {onAddMonitor && (
            <EmptyContent className="w-full max-w-md space-y-4">
              <AddMonitorInput onAdd={onAddMonitor} />
            </EmptyContent>
          )}
        </Empty>
      </PageBody>
    </PageLayout>
  );
}

function MonitorsDashboard({
  monitorList,
  onAddMonitor,
  scope,
}: {
  monitorList: MonitorList;
  onAddMonitor: AddMonitor;
  scope: DashboardScope;
}) {
  const { isAdmin, organizationId } = scope;
  const [openComposer, setOpenComposer] = useState<Composer | null>(null);

  return (
    <PageLayout width="content">
      <PageHeader>
        <PageTitle>Status</PageTitle>
        <StatusPageActions
          isAdmin={isAdmin}
          openComposer={openComposer}
          orgSlug={scope.orgSlug}
          setOpenComposer={setOpenComposer}
        />
      </PageHeader>
      <PageBody>
        <div className="space-y-8">
          <OverallStatusBanner {...monitorList} />
          {openComposer && (
            <OpenComposer
              composer={openComposer}
              monitors={monitorList.monitors}
              onClose={() => setOpenComposer(null)}
              organizationId={organizationId}
            />
          )}
          <ActiveIncidents isAdmin={isAdmin} organizationId={organizationId} />
          <ScheduledMaintenances
            isAdmin={isAdmin}
            organizationId={organizationId}
          />
          <MonitorGroups
            isAdmin={isAdmin}
            monitors={monitorList.monitors}
            organizationId={organizationId}
          />
          {onAddMonitor && <AddMonitorInput onAdd={onAddMonitor} />}
          <AlertChannels isAdmin={isAdmin} organizationId={organizationId} />
        </div>
      </PageBody>
    </PageLayout>
  );
}

function StatusPageActions({
  isAdmin,
  openComposer,
  orgSlug,
  setOpenComposer,
}: {
  isAdmin: boolean;
  openComposer: Composer | null;
  orgSlug: string;
  setOpenComposer: (composer: Composer | null) => void;
}) {
  const toggleComposer = (composer: Composer) =>
    setOpenComposer(openComposer === composer ? null : composer);

  return (
    <PageActions className="flex-wrap">
      <ButtonLink
        href={`/${orgSlug}/status`}
        rel="noopener"
        size="sm"
        target="_blank"
        variant="surface"
      >
        <ArrowSquareOut />
        View public page
      </ButtonLink>
      {isAdmin && (
        <>
          <Button
            aria-expanded={openComposer === "maintenance"}
            onClick={() => toggleComposer("maintenance")}
            size="sm"
            variant="surface"
          >
            <Wrench />
            Schedule maintenance
          </Button>
          <Button
            aria-expanded={openComposer === "incident"}
            onClick={() => toggleComposer("incident")}
            size="sm"
            variant="surface"
          >
            <Warning />
            Report incident
          </Button>
        </>
      )}
    </PageActions>
  );
}

function OpenComposer({
  composer,
  monitors,
  onClose,
  organizationId,
}: {
  composer: Composer;
  monitors: MonitorList["monitors"];
  onClose: () => void;
  organizationId: Id<"organizations">;
}) {
  const createIncident = useMutation(api.status.incidents.createIncident);
  const scheduleMaintenance = useMutation(
    api.status.maintenances.scheduleMaintenance
  );
  const monitorOptions = monitors.map(({ _id, isPublic, name }) => ({
    _id,
    isPublic,
    name,
  }));

  if (composer === "incident") {
    return (
      <IncidentComposer
        monitors={monitorOptions}
        onCancel={onClose}
        onSubmit={async (data) => {
          await createIncident({ organizationId, ...data });
          onClose();
        }}
      />
    );
  }
  return (
    <MaintenanceComposer
      monitors={monitorOptions}
      onCancel={onClose}
      onSubmit={async (data) => {
        await scheduleMaintenance({ organizationId, ...data });
        onClose();
      }}
    />
  );
}
