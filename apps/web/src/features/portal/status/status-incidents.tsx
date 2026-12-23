"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { SectionHead } from "@/components/page/section/section-head";
import { IncidentItem } from "@/components/status/incident/incident-item";
import type {
  OpenIncident,
  PastIncident,
} from "@/features/portal/status/status-words";
import {
  HISTORY_DAYS,
  toPublicIncidentView,
} from "@/features/portal/status/status-words";
import { incidentAnchor } from "@/features/status/hooks/use-scroll-to-incident";
import { countOf } from "@/lib/count-words";

const FIRST_SHOWN = 4;

/** Goes above everything else, told in full. */
export function OpenIncidents({
  incidents,
  now,
}: {
  incidents: readonly OpenIncident[];
  now: number;
}) {
  if (incidents.length === 0) {
    return null;
  }
  return (
    <section aria-label="Happening now" className="flex flex-col gap-8 ps-3.5">
      {incidents.map((incident) => (
        <IncidentItem
          headingLevel={2}
          id={incidentAnchor(incident._id)}
          incident={toPublicIncidentView(incident)}
          isOpen
          key={incident._id}
          now={now}
          showSeverity={false}
        />
      ))}
    </section>
  );
}

interface PastIncidentsProps {
  hasOpenIncident: boolean;
  incidents: readonly PastIncident[];
  /** Picked on a strip, or from a link. */
  linkedId: string | null;
  now: number;
}

/** What went wrong and how it ended. The newest tells its story; the others open. */
export function PastIncidents({
  hasOpenIncident,
  incidents,
  linkedId,
  now,
}: PastIncidentsProps) {
  const [isShowingAll, setIsShowingAll] = useState(false);
  const [toggled, setToggled] = useState<ReadonlyMap<string, boolean>>(
    new Map()
  );
  const linked = incidents.findIndex(({ _id }) => _id === linkedId);
  const shown = isShowingAll
    ? incidents
    : incidents.slice(0, Math.max(FIRST_SHOWN, linked + 1));
  const left = incidents.length - shown.length;
  return (
    <section aria-labelledby="past-incidents" className="flex flex-col gap-5">
      <SectionHead id="past-incidents" title="Past incidents" />
      {incidents.length === 0 ? (
        <Text as="p" tone="muted">
          {`${hasOpenIncident ? "Nothing else" : "Nothing"} went wrong in the last ${HISTORY_DAYS} days.`}
        </Text>
      ) : null}
      <div className="flex flex-col gap-6 ps-3.5">
        {shown.map((incident, index) => {
          const isOpen =
            toggled.get(incident._id) ??
            (linked === -1 ? index === 0 : index === linked);
          return (
            <IncidentItem
              id={incidentAnchor(incident._id)}
              incident={toPublicIncidentView(incident)}
              isOpen={isOpen}
              key={incident._id}
              now={now}
              onToggle={() =>
                setToggled(new Map(toggled).set(incident._id, !isOpen))
              }
              showSeverity={false}
            />
          );
        })}
      </div>
      {left > 0 ? (
        <Button
          className="self-start pointer-coarse:min-h-11"
          onClick={() => setIsShowingAll(true)}
          size="md"
          variant="surface"
        >
          {`Show ${countOf(left, "older incident")}`}
        </Button>
      ) : null}
    </section>
  );
}
