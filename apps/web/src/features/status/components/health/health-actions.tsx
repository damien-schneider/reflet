"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowUpRight, Plus } from "@phosphor-icons/react";
import type { HealthScope } from "@/features/status/lib/health/health-types";

interface HealthActionsProps {
  onReport?: () => void;
  scope: HealthScope;
}

export function HealthActions({ onReport, scope }: HealthActionsProps) {
  return (
    <>
      <ButtonLink
        href={`/${scope.orgSlug}/status`}
        rel="noopener"
        target="_blank"
        variant="ghost"
      >
        <ArrowUpRight aria-hidden="true" />
        Public page
      </ButtonLink>
      {onReport ? (
        <Button onClick={onReport} tone="primary" variant="solid">
          <Plus aria-hidden="true" />
          Report incident
        </Button>
      ) : null}
    </>
  );
}
