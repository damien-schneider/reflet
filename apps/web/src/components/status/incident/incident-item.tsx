"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { CaretRight } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useId } from "react";
import type { IncidentView } from "@/components/status/incident/incident-format";
import {
  affectedWords,
  incidentSpan,
  SEVERITY_LABEL,
  STAGE_LABEL,
} from "@/components/status/incident/incident-format";
import { StageTimeline } from "@/components/status/incident/stage-timeline";
import { formatUtcDay } from "@/components/status/uptime/uptime-format";

interface IncidentItemProps {
  /** Beside the date, e.g. a button that writes an update. */
  actions?: ReactNode;
  /** One quiet line under the timeline: who was told, and when. */
  footer?: ReactNode;
  headingLevel?: 2 | 3;
  id?: string;
  incident: IncidentView;
  isOpen: boolean;
  /** The next update, still being written; sits on top of the timeline. */
  next?: ReactNode;
  now: number;
  /** Leave out for an incident that is always shown in full. */
  onToggle?: () => void;
  /** Severity is the team's word; customers read what broke instead. */
  showSeverity?: boolean;
}

function IncidentTitle({
  controls,
  headingLevel,
  isOpen,
  onToggle,
  title,
}: {
  controls: string;
  headingLevel: 2 | 3;
  isOpen: boolean;
  onToggle?: () => void;
  title: string;
}) {
  return (
    <Heading
      className="min-w-0 flex-1 text-pretty [overflow-wrap:anywhere]"
      level={headingLevel}
      size="heading-4"
      weight="semibold"
    >
      {onToggle ? (
        <button
          aria-controls={controls}
          aria-expanded={isOpen}
          className="focus-visible:outline-ring group/title cursor-pointer rounded-sm text-start outline-offset-2 before:absolute before:inset-x-0 before:-inset-y-1 focus-visible:outline-2"
          onClick={onToggle}
          type="button"
        >
          {title}
          <CaretRight
            aria-hidden="true"
            className={cn(
              "ease-emphasized text-muted-foreground ms-1.5 inline size-3.5 align-[-0.125em] transition-transform duration-(--duration-base) motion-reduce:transition-none",
              isOpen && "rotate-90"
            )}
          />
        </button>
      ) : (
        title
      )}
    </Heading>
  );
}

function IncidentFacts({
  incident,
  now,
  showSeverity,
}: Required<Pick<IncidentItemProps, "incident" | "now" | "showSeverity">>) {
  const isResolved = incident.status === "resolved";
  const facts = [
    incidentSpan(incident, now),
    showSeverity ? SEVERITY_LABEL[incident.severity] : null,
    affectedWords(incident.affected),
  ].filter(Boolean);
  return (
    <Text as="p" size="label" tone="muted">
      <Text
        as="span"
        className="me-1.5"
        size="label"
        tone={isResolved ? "success" : "foreground"}
        weight="medium"
      >
        {STAGE_LABEL[incident.status]}
      </Text>
      {facts.join(" · ")}
    </Text>
  );
}

/** An incident as the team and its customers read it: what, how long, and what was said. */
export function IncidentItem({
  actions,
  footer,
  headingLevel = 3,
  id,
  incident,
  isOpen,
  next,
  now,
  onToggle,
  showSeverity = true,
}: IncidentItemProps) {
  const contentId = useId();
  return (
    <article className="relative flex scroll-mt-20 flex-col gap-3.5" id={id}>
      <span
        aria-hidden="true"
        className={cn(
          "absolute -start-3.5 top-1 h-3.5 w-1 rounded-full",
          incident.severity === "minor" ? "bg-slow" : "bg-down"
        )}
      />
      <div className="relative flex flex-col gap-0.5">
        <div className="flex items-baseline gap-4">
          <IncidentTitle
            controls={contentId}
            headingLevel={headingLevel}
            isOpen={isOpen}
            onToggle={onToggle}
            title={incident.title}
          />
          <Text
            as="span"
            className="shrink-0"
            numeric
            size="label"
            tone="muted"
          >
            <time dateTime={new Date(incident.startedAt).toISOString()}>
              {formatUtcDay(incident.startedAt)}
            </time>
          </Text>
          {actions ? <div className="relative shrink-0">{actions}</div> : null}
        </div>
        <IncidentFacts
          incident={incident}
          now={now}
          showSeverity={showSeverity}
        />
      </div>
      <div className="flex flex-col gap-2" hidden={!isOpen} id={contentId}>
        {isOpen ? (
          <>
            <StageTimeline
              next={next}
              openedBy={incident.openedBy}
              startedAt={incident.startedAt}
              updates={incident.updates}
            />
            {footer}
          </>
        ) : null}
      </div>
    </article>
  );
}
