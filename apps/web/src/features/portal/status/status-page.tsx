"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Heading } from "@ctrl-ui/react/ui/typography";
import type { Icon } from "@phosphor-icons/react";
import {
  CheckCircleIcon,
  ClockIcon,
  WarningCircleIcon,
  WrenchIcon,
} from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useSearchParams } from "next/navigation";
import { ProductIcon } from "@/components/brand/product-icon";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { EmptyState } from "@/components/state/empty-state";
import { usePortal } from "@/features/portal/hooks/use-portal";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";
import { PortalPageHead } from "@/features/portal/shell/frame/page-head";
import { PortalPage } from "@/features/portal/shell/frame/portal-frame";
import { StatusServices } from "@/features/portal/status/services/status-services";
import {
  OpenIncidents,
  PastIncidents,
} from "@/features/portal/status/status-incidents";
import { StatusMaintenance } from "@/features/portal/status/status-maintenance";
import { StatusUpdates } from "@/features/portal/status/status-updates";
import type {
  PastIncident,
  PublicStatus,
  PublicUptime,
  StatusMark,
} from "@/features/portal/status/status-words";
import {
  HISTORY_DAYS,
  statusHeadline,
} from "@/features/portal/status/status-words";
import { useScrollToIncident } from "@/features/status/hooks/use-scroll-to-incident";
import { useMinute } from "@/hooks/use-minute";

const MARK: Record<StatusMark, { className: string; icon: Icon }> = {
  down: { className: "text-down", icon: WarningCircleIcon },
  fine: { className: "text-olive", icon: CheckCircleIcon },
  slow: { className: "text-mark-slow", icon: WarningCircleIcon },
  unknown: { className: "text-muted-foreground", icon: ClockIcon },
  working: { className: "text-muted-foreground", icon: WrenchIcon },
};

export interface StatusSeed {
  history: PastIncident[];
  /** When the server asked, so its text and the first one here are the same. */
  readAt: number;
  status: PublicStatus | null;
  uptime: PublicUptime | null;
}

function StatusHead({
  now,
  portal,
  status,
}: {
  now: number;
  portal: Portal;
  status: PublicStatus;
}) {
  const { mark, title } = statusHeadline(status, now);
  const { className, icon: MarkIcon } = MARK[mark];
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="flex min-w-0 items-start gap-3" role="status">
        <MarkIcon
          aria-hidden="true"
          className={cn("mt-0.75 size-7 shrink-0", className)}
        />
        <Heading
          className="min-w-0 text-balance [overflow-wrap:anywhere]"
          level={1}
          size="heading-1"
        >
          {title}
        </Heading>
      </div>
      {status.canSubscribe ? <StatusUpdates portal={portal} /> : null}
    </header>
  );
}

function StatusBody({
  history,
  portal,
  readAt,
  status,
  uptime,
}: StatusSeed & { portal: Portal; status: PublicStatus }) {
  const now = useMinute() ?? readAt;
  const linkedId = useSearchParams().get("incident");
  useScrollToIncident(linkedId, true);
  const { activeIncidents, maintenances } = status;
  return (
    <div className="flex flex-col gap-8">
      <StatusHead now={now} portal={portal} status={status} />
      <OpenIncidents incidents={activeIncidents} now={now} />
      <StatusMaintenance
        maintenances={maintenances.filter(({ isActive }) => isActive)}
        title="Maintenance in progress"
      />
      <StatusServices
        incidents={[...activeIncidents, ...history]}
        now={now}
        onOpenIncident={(id) =>
          window.history.replaceState(null, "", `?incident=${id}`)
        }
        status={status}
        uptime={uptime ?? undefined}
      />
      <StatusMaintenance
        maintenances={maintenances.filter(({ isActive }) => !isActive)}
        title="Planned maintenance"
      />
      <PastIncidents
        hasOpenIncident={activeIncidents.length > 0}
        incidents={history}
        key={linkedId}
        linkedId={linkedId}
        now={now}
      />
    </div>
  );
}

function StatusLoading() {
  return (
    <div className="flex flex-col gap-10">
      <Skeleton className="h-9 w-72 max-w-full" />
      <ListSkeleton label="Loading the status" rows={4} shape="table" />
    </div>
  );
}

function NothingWatched({ name }: { name: string }) {
  return (
    <>
      <PortalPageHead title="Status">
        {`What works at ${name}, and what doesn’t.`}
      </PortalPageHead>
      <EmptyState
        description={`When ${name} starts watching its services, their uptime appears here.`}
        icon={<ProductIcon name="status" />}
        title="Nothing to show yet"
      />
    </>
  );
}

function StatusOf({ portal, seed }: { portal: Portal; seed: StatusSeed }) {
  const { name, slug } = portal.org;
  const args = { orgSlug: slug };
  const queries = api.status.publicQueries;
  const live = useQuery(queries.getPublicStatus, args);
  const uptime = useQuery(queries.getPublicUptimeBars, args) ?? seed.uptime;
  const history =
    useQuery(queries.getPublicIncidentHistory, {
      ...args,
      days: HISTORY_DAYS,
    }) ?? seed.history;
  const status = live ?? seed.status;
  if (!status) {
    return live === undefined ? (
      <StatusLoading />
    ) : (
      <NothingWatched name={name} />
    );
  }
  const isBare =
    status.overallStatus === "no_monitors" &&
    status.activeIncidents.length === 0 &&
    status.maintenances.length === 0 &&
    history.length === 0;
  return isBare ? (
    <NothingWatched name={name} />
  ) : (
    <StatusBody
      history={history}
      portal={portal}
      readAt={seed.readAt}
      status={status}
      uptime={uptime}
    />
  );
}

/** Is it working? Said first, then shown day by day. */
export function StatusPage({
  request,
  seed,
}: {
  request: PortalRequest;
  seed: StatusSeed;
}) {
  const portal = usePortal(request);
  return (
    <PortalPage>
      {portal ? <StatusOf portal={portal} seed={seed} /> : null}
    </PortalPage>
  );
}
