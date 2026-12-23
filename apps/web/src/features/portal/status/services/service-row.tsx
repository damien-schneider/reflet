"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { UptimeDay } from "@/components/status/uptime/uptime-days";
import { UptimeRow } from "@/components/status/uptime/uptime-row";
import type { UptimeScrub } from "@/components/status/uptime/use-uptime-scrub";
import type {
  PublicUptime,
  Service,
} from "@/features/portal/status/status-words";
import { serviceStanding } from "@/features/portal/status/status-words";

/** Response times are for the curious, so they arrive when asked for. */
const LatencyChart = dynamic(() =>
  import("@/features/status/components/sheet/latency-chart").then(
    (module) => module.LatencyChart
  )
);

interface ServiceRowProps {
  now: number;
  /** Set on a day that has an incident to read. */
  onOpenDay?: (day: UptimeDay) => void;
  scrub: UptimeScrub;
  service: Service;
  /** `undefined` while the days load. */
  uptime?: PublicUptime[string]["days"];
}

export function ServiceRow({
  now,
  onOpenDay,
  scrub,
  service,
  uptime,
}: ServiceRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const standing = serviceStanding(service, now);
  const hasLatency = service.latencyByHour.length > 0;
  return (
    <div className="flex flex-col gap-3">
      <UptimeRow
        buckets={uptime}
        createdAt={service.createdAt}
        isOpen={hasLatency ? isOpen : undefined}
        isTrouble={standing.words !== undefined}
        meta={standing.words}
        name={service.name}
        now={standing.now}
        onOpen={hasLatency ? () => setIsOpen(!isOpen) : undefined}
        onOpenDay={onOpenDay}
        openHint="Click to read what happened"
        pulseKey={service.lastCheckedAt ?? undefined}
        scrub={scrub}
      />
      {isOpen ? (
        <section aria-label={`Response time of ${service.name}`}>
          <LatencyChart latencyByHour={service.latencyByHour} />
        </section>
      ) : null}
    </div>
  );
}
