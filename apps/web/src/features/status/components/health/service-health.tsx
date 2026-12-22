"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { Page } from "@/components/page/page";
import type { UptimeDay } from "@/components/status/uptime/uptime-days";
import { AlertsSection } from "@/features/status/components/alerts/alerts-section";
import { HealthActions } from "@/features/status/components/health/health-actions";
import { HealthSkeleton } from "@/features/status/components/health/health-skeleton";
import { NoMonitors } from "@/features/status/components/health/no-monitors";
import { incidentAnchor } from "@/features/status/components/incidents/incident-entry";
import { OpenIncidents } from "@/features/status/components/incidents/open-incidents";
import {
  PastIncidents,
  usePastIncidents,
} from "@/features/status/components/incidents/past-incidents";
import { ReportIncidentDialog } from "@/features/status/components/incidents/report-incident-dialog";
import { MaintenanceSection } from "@/features/status/components/maintenance/maintenance-section";
import { MonitorsSection } from "@/features/status/components/monitors/monitors-section";
import { useHealthParams } from "@/features/status/hooks/use-health-params";
import { useNow } from "@/features/status/hooks/use-now";
import type {
  HealthScope,
  Incident,
  Monitor,
  MonitorList,
} from "@/features/status/lib/health/health-types";
import {
  healthSummary,
  healthTitle,
} from "@/features/status/lib/health/health-words";
import { incidentOnDay } from "@/features/status/lib/health/incident-views";

/** Brings the incident a link or a day points at into view, once it is drawn. */
function useScrollToIncident(incidentId: string | null, isReady: boolean) {
  useEffect(() => {
    if (incidentId && isReady) {
      const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)");
      document.getElementById(incidentAnchor(incidentId))?.scrollIntoView({
        behavior: isCalm.matches ? "auto" : "smooth",
        block: "center",
      });
    }
  }, [incidentId, isReady]);
}

interface HealthBodyProps {
  monitors: Monitor[];
  openIncidents: readonly Incident[];
  scope: HealthScope;
}

function HealthBody({ monitors, openIncidents, scope }: HealthBodyProps) {
  const { incidentId, showIncident, showMonitor } = useHealthParams();
  const past = usePastIncidents(scope);
  const now = useNow();
  const pastIncidents =
    past.status === "LoadingFirstPage" ? undefined : past.results;
  useScrollToIncident(incidentId, pastIncidents !== undefined);

  /** A bad day leads to its incident, or to the checks when nobody wrote one. */
  const openDay = (monitor: Monitor, day: UptimeDay) => {
    const incident = incidentOnDay({
      day,
      incidents: [...openIncidents, ...past.results],
      monitorId: monitor._id,
      now,
    });
    if (incident) {
      showIncident(incident._id);
    } else {
      showMonitor(monitor._id);
    }
  };

  return (
    <div className="flex flex-col gap-12">
      <OpenIncidents
        incidents={openIncidents}
        monitors={monitors}
        scope={scope}
      />
      <MonitorsSection monitors={monitors} onOpenDay={openDay} scope={scope} />
      <div className="flex flex-col gap-x-18 gap-y-12 lg:flex-row">
        <PastIncidents
          incidents={pastIncidents}
          key={incidentId}
          openId={incidentId}
          scope={scope}
        />
        <div className="flex shrink-0 flex-col gap-10 lg:w-70">
          <MaintenanceSection monitors={monitors} scope={scope} />
          <AlertsSection scope={scope} />
        </div>
      </div>
    </div>
  );
}

function useHealth({ organizationId }: HealthScope) {
  const list = useQuery(api.status.monitors.listMonitors, { organizationId });
  const openIncidents = useQuery(api.status.incidents.getActiveIncidents, {
    organizationId,
  });
  const followers = useQuery(
    api.status.subscriptions.getConfirmedSubscriberCount,
    { organizationId }
  );
  return list && openIncidents ? { followers, list, openIncidents } : null;
}

const summaryOf = (
  list: MonitorList,
  scope: HealthScope,
  followers: ReturnType<typeof useHealth>
): string | null => {
  if (list.monitors.length === 0) {
    return "Tell customers before they ask. Reflet checks an address around the clock and keeps the public page up to date.";
  }
  return followers?.followers
    ? healthSummary({
        followers: followers.followers,
        isPublic: scope.isPublic,
        monitors: list.monitors,
      })
    : null;
};

/** The title is the answer; everything below it is the reason. */
export function ServiceHealth({ scope }: { scope: HealthScope }) {
  const health = useHealth(scope);
  const [isReporting, setIsReporting] = useState(false);
  if (!health) {
    return <HealthSkeleton />;
  }
  const { list, openIncidents } = health;
  const hasMonitors = list.monitors.length > 0;
  return (
    <Page
      actions={
        hasMonitors ? (
          <HealthActions
            onReport={scope.isAdmin ? () => setIsReporting(true) : undefined}
            scope={scope}
          />
        ) : undefined
      }
      summary={summaryOf(list, scope, health)}
      title={healthTitle({ ...list, openIncidents: openIncidents.length })}
    >
      {hasMonitors ? (
        <HealthBody
          monitors={list.monitors}
          openIncidents={openIncidents}
          scope={scope}
        />
      ) : (
        <NoMonitors scope={scope} />
      )}
      <ReportIncidentDialog
        monitors={list.monitors}
        onOpenChange={setIsReporting}
        open={isReporting}
        scope={scope}
      />
    </Page>
  );
}
