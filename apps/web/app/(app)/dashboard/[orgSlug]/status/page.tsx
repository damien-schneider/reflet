"use client";

import { use } from "react";
import { HealthGate } from "@/features/status/components/health/health-gate";
import { ServiceHealth } from "@/features/status/components/health/service-health";

export default function ServiceHealthPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = use(params);
  return (
    <HealthGate orgSlug={orgSlug}>
      {(scope) => <ServiceHealth scope={scope} />}
    </HealthGate>
  );
}
