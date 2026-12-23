import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { ProNote } from "@/features/project/components/pro-note";
import { DomainForm } from "@/features/support-email/components/domain/domain-form";
import { DomainStatus } from "@/features/support-email/components/domain/domain-status";
import type { SupportEmailSettings } from "@/features/support-email/lib/support-email-types";

interface SendingDomainProps {
  organizationId: Id<"organizations">;
  settings: SupportEmailSettings;
}

/** A domain added on Pro stays here after a downgrade, so it can be removed. */
export function SendingDomain({
  organizationId,
  settings: { domain, isPro },
}: SendingDomainProps) {
  if (!(domain || isPro)) {
    return <ProNote>Sending from your own domain is part of Pro.</ProNote>;
  }
  return (
    <div className="flex flex-col gap-5">
      {isPro ? null : (
        <ProNote>
          Your plan no longer includes sending from your own domain, so
          customers get a link to read your replies.
        </ProNote>
      )}
      {domain ? (
        <DomainStatus domain={domain} organizationId={organizationId} />
      ) : (
        <DomainForm organizationId={organizationId} />
      )}
    </div>
  );
}
