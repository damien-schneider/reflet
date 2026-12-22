"use client";

import { SectionHead } from "@/components/page/section-head";
import { IncidentEntry } from "@/features/status/components/incidents/incident-entry";
import { UpdateForm } from "@/features/status/components/incidents/update-form";
import { useAudience } from "@/features/status/hooks/use-audience";
import { isTeamOnly } from "@/features/status/lib/health/audience-words";
import type {
  HealthScope,
  Incident,
  Monitor,
} from "@/features/status/lib/health/health-types";

interface OpenIncidentsProps {
  incidents: readonly Incident[];
  monitors: readonly Monitor[];
  scope: HealthScope;
}

function OpenIncident({
  incident,
  monitors,
  scope,
}: Omit<OpenIncidentsProps, "incidents"> & { incident: Incident }) {
  const audience = useAudience(
    scope,
    !isTeamOnly(monitors, new Set(incident.affectedMonitorIds))
  );
  return (
    <IncidentEntry
      incident={incident}
      isOpen
      next={
        scope.isAdmin ? (
          <UpdateForm audience={audience} incident={incident} />
        ) : undefined
      }
    />
  );
}

/** Goes above everything else: this is what people open the page for. */
export function OpenIncidents({ incidents, ...rest }: OpenIncidentsProps) {
  if (incidents.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="open-incidents" className="flex flex-col gap-5">
      <SectionHead
        count={incidents.length > 1 ? incidents.length : undefined}
        id="open-incidents"
        title="Happening now"
      />
      {incidents.map((incident) => (
        <OpenIncident {...rest} incident={incident} key={incident._id} />
      ))}
    </section>
  );
}
