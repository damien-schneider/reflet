"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import type { IncidentSeverity } from "@/components/status/incident/incident-format";
import { useAudience } from "@/features/status/hooks/use-audience";
import { isTeamOnly } from "@/features/status/lib/health/audience-words";
import type {
  HealthScope,
  Monitor,
  MonitorId,
} from "@/features/status/lib/health/health-types";
import { isFailingNow } from "@/features/status/lib/health/health-words";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

interface IncidentDraft {
  affected: Set<MonitorId>;
  message: string;
  severity: IncidentSeverity;
  title: string;
}

interface ReportIncidentOptions {
  monitors: readonly Monitor[];
  onDone: () => void;
  scope: HealthScope;
}

/** Starts from what is failing now, so the first notice takes one sentence. */
const startDraft = (monitors: readonly Monitor[]): IncidentDraft => ({
  affected: new Set(
    monitors.filter(isFailingNow).map((monitor) => monitor._id)
  ),
  message: "",
  severity: "major",
  title: "",
});

export function useReportIncident({
  monitors,
  onDone,
  scope,
}: ReportIncidentOptions) {
  const createIncident = useMutation(api.status.incidents.createIncident);
  const [draft, setDraft] = useState(() => startDraft(monitors));
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const audience = useAudience(scope, !isTeamOnly(monitors, draft.affected));
  const title = draft.title.trim();
  const message = draft.message.trim();
  const canSubmit = title !== "" && message !== "";

  const submit = () => {
    if (!canSubmit || isPending) {
      return;
    }
    withPending(setIsPending, async () => {
      try {
        await createIncident({
          affectedMonitorIds: [...draft.affected],
          message,
          organizationId: scope.organizationId,
          severity: draft.severity,
          title,
        });
        onDone();
      } catch (failure) {
        setError(
          convexErrorMessage(
            failure,
            "Couldn’t publish the incident. Your text is still here. Try again."
          )
        );
      }
    });
  };

  return {
    audience,
    canSubmit,
    change: (change: Partial<IncidentDraft>) =>
      setDraft((current) => ({ ...current, ...change })),
    draft,
    error,
    isPending,
    submit,
  };
}

export type ReportIncidentForm = ReturnType<typeof useReportIncident>;
