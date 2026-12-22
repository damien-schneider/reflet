"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import { usePaginatedQuery, useQuery } from "convex/react";
import { useId, useState } from "react";
import { GroupHead } from "@/components/list/group-head";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { Page } from "@/components/page/page-frame";
import { TopBar } from "@/components/page/top-bar";
import { EmptyState } from "@/components/state/empty-state";
import { IncidentEntry } from "@/features/status/components/incidents/incident-entry";
import type { HealthScope } from "@/features/status/lib/health/health-types";
import { cappedWords } from "@/features/status/lib/health/health-words";
import type { IncidentMonth } from "@/features/status/lib/health/incident-views";
import { groupByMonth } from "@/features/status/lib/health/incident-views";

const PAGE_SIZE = 25;
const YEAR = 365;

function MonthSection({ month }: { month: IncidentMonth }) {
  const id = useId();
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set());
  const toggle = (incidentId: string) => {
    const next = new Set(openIds);
    if (!next.delete(incidentId)) {
      next.add(incidentId);
    }
    setOpenIds(next);
  };
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <GroupHead count={month.incidents.length} id={id} label={month.label} />
      <div className="flex flex-col gap-6">
        {month.incidents.map((incident) => (
          <IncidentEntry
            incident={incident}
            isOpen={openIds.has(incident._id)}
            key={incident._id}
            onToggle={() => toggle(incident._id)}
          />
        ))}
      </div>
    </section>
  );
}

/** Every incident ever, newest first, by the month it started in. */
export function AllIncidents({ scope }: { scope: HealthScope }) {
  const { organizationId, orgSlug } = scope;
  const list = usePaginatedQuery(
    api.status.incidents.listIncidents,
    { organizationId },
    { initialNumItems: PAGE_SIZE }
  );
  const counts = useQuery(api.status.incidents.getIncidentCounts, {
    days: YEAR,
    organizationId,
  });
  const isLoading = list.status === "LoadingFirstPage";
  const total = counts
    ? cappedWords({ count: counts.inPeriod, isCapped: counts.isCapped })
    : null;
  const noun = counts?.inPeriod === 1 ? "incident" : "incidents";
  return (
    <Page
      bar={
        <TopBar
          back={{
            href: `/dashboard/${orgSlug}/status`,
            label: "Service health",
          }}
          crumbs={[
            { href: `/dashboard/${orgSlug}/status`, label: "Service health" },
            { label: "All incidents" },
          ]}
        />
      }
      summary={total === null ? null : `${total} ${noun} in the last year.`}
      title="All incidents"
    >
      {isLoading ? (
        <ListSkeleton label="Loading incidents" rows={6} shape="table" />
      ) : null}
      {!isLoading && list.results.length === 0 ? (
        <EmptyState
          description="Incidents your monitors open, and the ones you report, stay here."
          title="Nothing has gone wrong yet"
        />
      ) : null}
      <div className="flex flex-col gap-10">
        {groupByMonth(list.results).map((month) => (
          <MonthSection key={month.label} month={month} />
        ))}
        {list.status === "CanLoadMore" || list.status === "LoadingMore" ? (
          <Button
            className="self-center"
            disabled={list.status === "LoadingMore"}
            onClick={() => list.loadMore(PAGE_SIZE)}
            variant="surface"
          >
            {list.status === "LoadingMore" ? "Loading…" : "Show older"}
          </Button>
        ) : null}
      </div>
    </Page>
  );
}
