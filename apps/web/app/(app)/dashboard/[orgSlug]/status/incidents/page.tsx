"use client";

import { use } from "react";
import { HealthGate } from "@/features/status/components/health/health-gate";
import { AllIncidents } from "@/features/status/components/incidents/all-incidents";

export default function AllIncidentsPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = use(params);
  return (
    <HealthGate orgSlug={orgSlug}>
      {(scope) => <AllIncidents scope={scope} />}
    </HealthGate>
  );
}
