"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { RelativeAge } from "@/components/list/relative-age";
import { Notice } from "@/components/state/notice";
import { DnsRecords } from "@/features/support-email/components/domain/dns-records";
import { RemoveDomain } from "@/features/support-email/components/domain/remove-domain";
import { SenderForm } from "@/features/support-email/components/domain/sender-form";
import { StatusLine } from "@/features/support-email/components/status-line";
import { TaskError } from "@/features/support-email/components/task-error";
import { useEmailTask } from "@/features/support-email/hooks/use-email-task";
import { domainStatus } from "@/features/support-email/lib/domain-facts";
import type { SendingDomain } from "@/features/support-email/lib/support-email-types";

interface DomainStatusProps {
  domain: SendingDomain;
  organizationId: Id<"organizations">;
}

function CheckAgain({ domain, organizationId }: DomainStatusProps) {
  const checkDomain = useMutation(
    api.support.email.domains.mutations.checkSendingDomain
  );
  const { error, isBusy, run } = useEmailTask(
    "Couldn’t check the domain. Try again."
  );
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button
          disabled={isBusy}
          focusableWhenDisabled
          onClick={() => run(() => checkDomain({ organizationId }))}
          size="sm"
          variant="surface"
        >
          {isBusy ? "Checking…" : "Check now"}
        </Button>
        <Text as="span" size="label" tone="muted">
          Last checked <RelativeAge at={domain.lastCheckedAt} inSentence />
        </Text>
      </div>
      <TaskError>{error}</TaskError>
    </>
  );
}

/** A domain on its way to verified, or already sending. */
export function DomainStatus({ domain, organizationId }: DomainStatusProps) {
  const { text, tone } = domainStatus(domain);
  const isVerified = domain.status === "verified";
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-col items-start gap-3">
        <Text as="p" className="wrap-anywhere" mono size="label">
          {domain.domain}
        </Text>
        <StatusLine isLive tone={tone}>
          {text}
        </StatusLine>
        {domain.error ? <Notice tone="error">{domain.error}</Notice> : null}
        {isVerified ? null : (
          <CheckAgain domain={domain} organizationId={organizationId} />
        )}
      </div>
      {isVerified || domain.records.length === 0 ? null : (
        <DnsRecords records={domain.records} />
      )}
      <SenderForm domain={domain} organizationId={organizationId} />
      <div>
        <RemoveDomain domain={domain.domain} organizationId={organizationId} />
      </div>
    </div>
  );
}
