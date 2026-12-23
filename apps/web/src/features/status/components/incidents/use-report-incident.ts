"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { isFailingNow } from "@reflet/backend/convex/status/lib/monitors/monitor_health";
import { useMutation } from "convex/react";
import { useAudience } from "@/features/status/hooks/use-audience";
import { useKeptDraft } from "@/features/status/hooks/use-kept-draft";
import {
  existingServices,
  isPickGone,
  isTeamOnly,
} from "@/features/status/lib/health/audience-words";
import type {
  HealthScope,
  Monitor,
} from "@/features/status/lib/health/health-types";
import type { IncidentDraft } from "@/store/status-drafts";
import { incidentDraftsAtom } from "@/store/status-drafts";

interface ReportIncidentOptions {
  monitors: readonly Monitor[];
  scope: HealthScope;
}

/** Starts from what is failing now, so the first notice takes one sentence. */
const startDraft = (monitors: readonly Monitor[]): IncidentDraft => ({
  affected: monitors.filter(isFailingNow).map((monitor) => monitor._id),
  message: "",
  severity: "major",
  title: "",
});

export function useReportIncident({ monitors, scope }: ReportIncidentOptions) {
  const createIncident = useMutation(api.status.incidents.createIncident);
  const {
    change,
    draft: kept,
    forget,
  } = useKeptDraft({
    draftsAtom: incidentDraftsAtom,
    id: scope.organizationId,
    start: () => startDraft(monitors),
  });
  const draft = {
    ...kept,
    affected: existingServices(monitors, kept.affected),
  };
  const audience = useAudience(scope, !isTeamOnly(monitors, draft.affected));
  const title = draft.title.trim();
  const message = draft.message.trim();

  const publish = async () => {
    await createIncident({
      affectedMonitorIds: draft.affected,
      message,
      organizationId: scope.organizationId,
      severity: draft.severity,
      title,
    });
    forget();
  };

  return {
    audience,
    change,
    draft,
    isPickGone: isPickGone(monitors, kept.affected),
    problems: {
      message: message ? null : "Tell people what you know so far.",
      title: title ? null : "Say what is wrong, in a few words.",
    },
    publish,
  };
}

export type ReportIncidentForm = ReturnType<typeof useReportIncident>;
