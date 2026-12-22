"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { EnvelopeSimple } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { noticeWords } from "@/components/status/incident/incident-format";
import { IncidentItem } from "@/components/status/incident/incident-item";
import { useNow } from "@/features/status/hooks/use-now";
import { incidentAnchor } from "@/features/status/hooks/use-scroll-to-incident";
import type { Incident } from "@/features/status/lib/health/health-types";
import { toIncidentView } from "@/features/status/lib/health/incident-views";

function NoticeLine({ incident }: { incident: Incident }) {
  const words = noticeWords({
    count: incident.subscribersNotifiedCount,
    isResolved: incident.status === "resolved",
    sentAt: incident.subscribersNotifiedAt,
  });
  return words ? (
    <Text
      as="p"
      className="flex items-center gap-2"
      numeric
      size="label"
      tone="muted"
    >
      <EnvelopeSimple aria-hidden="true" className="size-3.5 shrink-0" />
      {words}
    </Text>
  ) : null;
}

interface IncidentEntryProps {
  incident: Incident;
  isOpen: boolean;
  next?: ReactNode;
  onToggle?: () => void;
}

export function IncidentEntry({
  incident,
  isOpen,
  next,
  onToggle,
}: IncidentEntryProps) {
  return (
    <IncidentItem
      footer={<NoticeLine incident={incident} />}
      id={incidentAnchor(incident._id)}
      incident={toIncidentView(incident)}
      isOpen={isOpen}
      next={next}
      now={useNow()}
      onToggle={onToggle}
    />
  );
}
