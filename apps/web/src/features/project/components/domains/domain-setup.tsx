"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { StepList } from "@/components/developer/step-list";
import { DnsRecordsTable } from "@/components/dns-records-table";
import { RelativeAge } from "@/components/list/relative-age";
import { Notice } from "@/components/state/notice";
import { useProjectContext } from "@/features/project/components/project-context";
import type { DomainSettings } from "@/features/project/lib/domain-facts";
import {
  DOMAIN_PROBLEM_TEXT,
  domainRecords,
} from "@/features/project/lib/domain-facts";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface CheckNowProps {
  /** What the last check missed, e.g. "The TXT record isn’t there yet." */
  finding: string | null;
  lastCheckedAt: number | undefined;
}

function CheckNow({ finding, lastCheckedAt }: CheckNowProps) {
  const { organizationId } = useProjectContext();
  const check = useMutation(api.domains.publicMutations.checkVerification);
  const [askedAt, setAskedAt] = useState<number | null>(null);
  // The check runs after the mutation, so wait until its answer is written.
  const isChecking = askedAt !== null && (lastCheckedAt ?? 0) < askedAt;

  const handleCheck = async () => {
    setAskedAt(Date.now());
    try {
      await check({ organizationId });
    } catch (error) {
      setAskedAt(null);
      toast.error(
        convexErrorMessage(error, "Couldn’t check the domain. Try again.")
      );
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Button
        disabled={isChecking}
        focusableWhenDisabled
        onClick={handleCheck}
        variant="surface"
      >
        {isChecking ? <Spinner aria-hidden="true" size="xs" /> : null}
        Check now
      </Button>
      {lastCheckedAt ? (
        <Text aria-live="polite" size="label" tone="muted">
          Last checked <RelativeAge at={lastCheckedAt} inSentence />
          {finding ? `. ${finding}` : null}
        </Text>
      ) : null}
    </div>
  );
}

/** From a domain that was added to one that opens the portal. */
export function DomainSetup({ settings }: { settings: DomainSettings }) {
  const { isAdmin } = useProjectContext();
  const {
    customDomain,
    customDomainError,
    customDomainLastCheckedAt,
    customDomainStatus,
  } = settings;
  const records = domainRecords(settings);
  const problem = customDomainError
    ? DOMAIN_PROBLEM_TEXT[customDomainError]
    : null;
  const isRefused = customDomainStatus === "error";

  if (!isAdmin) {
    return (
      <Text as="p" className="text-pretty" tone="muted">
        An admin is setting this domain up. Until it is ready, use the address
        above.
      </Text>
    );
  }

  return (
    <>
      {isRefused && problem ? <Notice tone="error">{problem}</Notice> : null}
      <StepList
        size="sm"
        steps={[
          {
            content: <DnsRecordsTable records={records} />,
            id: "records",
            line: `Add ${records.length === 1 ? "this record" : `these ${records.length} records`} where you manage the domain.`,
            title: "Point the domain here",
          },
          {
            content: (
              <CheckNow
                finding={isRefused ? null : problem}
                lastCheckedAt={customDomainLastCheckedAt}
              />
            ),
            id: "wait",
            line: `Reflet looks every few minutes. It can take up to 48 hours until the records show up everywhere, and then https://${customDomain} opens your portal. Reflet lets go of a domain that isn’t verified within 7 days, or as soon as another workspace proves it is theirs.`,
            title: "Wait for it to go live",
          },
        ]}
      />
    </>
  );
}
