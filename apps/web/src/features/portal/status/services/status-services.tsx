"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { GroupHead } from "@/components/list/group-head";
import { useMinWidth } from "@/components/page/pane/use-min-width";
import { UptimeBoard } from "@/components/status/uptime/uptime-board";
import type { UptimeDay } from "@/components/status/uptime/uptime-days";
import { formatUtcDay } from "@/components/status/uptime/uptime-format";
import { useUptimeScrub } from "@/components/status/uptime/use-uptime-scrub";
import { ServiceRow } from "@/features/portal/status/services/service-row";
import type {
  OpenIncident,
  PastIncident,
  PublicStatus,
  PublicUptime,
  Service,
} from "@/features/portal/status/status-words";
import { updatedWords } from "@/features/portal/status/status-words";
import { incidentOnDay } from "@/features/status/lib/health/incident-views";

interface StatusServicesProps {
  incidents: readonly (OpenIncident | PastIncident)[];
  now: number;
  onOpenIncident: (id: string) => void;
  status: PublicStatus;
  uptime?: PublicUptime;
}

/** Ninety days of every service over one axis. A phone has room for thirty. */
export function StatusServices({
  incidents,
  now,
  onOpenIncident,
  status,
  uptime,
}: StatusServicesProps) {
  const window = useMinWidth("sm") ? 90 : 30;
  const scrub = useUptimeScrub(window);
  const groups = status.monitorGroups;
  const incidentOf = (service: Service, date: string) =>
    incidentOnDay({
      day: { bucket: null, date, kind: "none" },
      incidents,
      monitorId: service._id,
      now,
    });

  const renderService = (service: Service) => {
    const picked = scrub.date ? incidentOf(service, scrub.date) : undefined;
    return (
      <li key={service._id}>
        <ServiceRow
          now={now}
          onOpenDay={
            picked ? (_: UptimeDay) => onOpenIncident(picked._id) : undefined
          }
          scrub={scrub}
          service={service}
          uptime={uptime && (uptime[service._id]?.days ?? [])}
        />
      </li>
    );
  };

  return (
    <section aria-label="Services" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <Text as="p" size="body-lg" tone="muted" weight="medium">
          {scrub.date
            ? `Uptime on ${formatUtcDay(scrub.date)}`
            : `Uptime over the last ${window} days`}
        </Text>
        <Text as="p" numeric suppressHydrationWarning tone="muted">
          {updatedWords(status, now)}
        </Text>
      </div>
      <UptimeBoard scrub={scrub}>
        {groups.map((group) => (
          <section
            aria-label={group.name}
            className="flex flex-col gap-3"
            key={group.name}
          >
            {groups.length > 1 ? <GroupHead label={group.name} /> : null}
            <ul className="flex flex-col gap-5.5">
              {group.monitors.map(renderService)}
            </ul>
          </section>
        ))}
      </UptimeBoard>
    </section>
  );
}
