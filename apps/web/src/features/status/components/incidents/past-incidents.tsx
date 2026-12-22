"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { usePaginatedQuery, useQuery } from "convex/react";
import { useState } from "react";
import { ArrowLink } from "@/components/list/arrow-link";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { SectionHead } from "@/components/page/section-head";
import { IncidentEntry } from "@/features/status/components/incidents/incident-entry";
import type {
  HealthScope,
  Incident,
} from "@/features/status/lib/health/health-types";
import { cappedWords } from "@/features/status/lib/health/health-words";

export const INCIDENT_DAYS = 90;
const SHOWN = 4;

/** Resolved incidents of the window, for the list and for the days that link to them. */
export const usePastIncidents = ({ organizationId }: HealthScope) =>
  usePaginatedQuery(
    api.status.incidents.listIncidents,
    { days: INCIDENT_DAYS, organizationId, resolvedOnly: true },
    { initialNumItems: 50 }
  );

interface PastIncidentsProps {
  /** `undefined` while loading. */
  incidents?: readonly Incident[];
  /** Opened from a day on a strip, or from a link. */
  openId: string | null;
  scope: HealthScope;
}

function IncidentList({
  incidents,
  openId,
}: {
  incidents: readonly Incident[];
  openId: string | null;
}) {
  const [toggled, setToggled] = useState<ReadonlyMap<string, boolean>>(
    new Map()
  );
  const linked = incidents.findIndex((incident) => incident._id === openId);
  const shown = incidents.slice(0, Math.max(SHOWN, linked + 1));
  const isOpen = (id: string, index: number) =>
    toggled.get(id) ?? (openId === null ? index === 0 : id === openId);
  return (
    <div className="flex flex-col gap-6">
      {shown.map((incident, index) => {
        const open = isOpen(incident._id, index);
        return (
          <IncidentEntry
            incident={incident}
            isOpen={open}
            key={incident._id}
            onToggle={() =>
              setToggled(new Map(toggled).set(incident._id, !open))
            }
          />
        );
      })}
    </div>
  );
}

/** What went wrong lately. The newest tells its story; the others open. */
export function PastIncidents({
  incidents,
  openId,
  scope,
}: PastIncidentsProps) {
  const counts = useQuery(api.status.incidents.getIncidentCounts, {
    days: INCIDENT_DAYS,
    organizationId: scope.organizationId,
  });
  return (
    <section
      aria-labelledby="past-incidents"
      className="flex min-w-0 flex-1 flex-col gap-5"
    >
      <SectionHead
        actions={
          <ArrowLink href={`/dashboard/${scope.orgSlug}/status/incidents`}>
            All incidents
          </ArrowLink>
        }
        count={
          counts && counts.inPeriod > 0
            ? `${cappedWords({ count: counts.inPeriod, isCapped: counts.isCapped })} in the last ${INCIDENT_DAYS} days`
            : undefined
        }
        id="past-incidents"
        title="Incidents"
      />
      {incidents === undefined ? (
        <ListSkeleton label="Loading incidents" rows={2} shape="table" />
      ) : null}
      {incidents?.length === 0 ? (
        <Text as="p" tone="muted">
          {counts && counts.active > 0
            ? `Nothing else in the last ${INCIDENT_DAYS} days.`
            : `Nothing has gone wrong in the last ${INCIDENT_DAYS} days.`}
        </Text>
      ) : null}
      {incidents && incidents.length > 0 ? (
        <IncidentList incidents={incidents} openId={openId} />
      ) : null}
    </section>
  );
}
