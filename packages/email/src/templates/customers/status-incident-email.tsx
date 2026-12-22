import {
  EmailAction,
  EmailHeading,
  EmailStrong,
  EmailText,
} from "../../layout/content";
import type { CustomerBrandProps } from "../../layout/customer-layout";
import { CustomerLayout } from "../../layout/customer-layout";

type IncidentStatus =
  "investigating" | "identified" | "monitoring" | "resolved";
type IncidentSeverity = "minor" | "major" | "critical";

interface StatusIncidentEmailProps extends CustomerBrandProps {
  affectedMonitorNames?: string[];
  message?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  statusPageUrl?: string;
  title?: string;
  unsubscribeUrl?: string;
}

const STATUS_LABELS: Record<IncidentStatus, string> = {
  identified: "Identified",
  investigating: "Investigating",
  monitoring: "Monitoring",
  resolved: "Resolved",
};

const SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  critical: "Critical",
  major: "Major",
  minor: "Minor",
};

export function StatusIncidentEmail({
  affectedMonitorNames = ["API"],
  message = "We’re looking into a rise in API errors.",
  hideBranding,
  organizationLogo,
  organizationName = "Acme",
  severity = "major",
  status = "investigating",
  statusPageUrl = "https://example.com/status",
  title = "API errors",
  unsubscribeUrl = "https://example.com/unsubscribe",
}: StatusIncidentEmailProps) {
  const statusLabel = STATUS_LABELS[status];

  return (
    <CustomerLayout
      hideBranding={hideBranding}
      organizationLogo={organizationLogo}
      organizationName={organizationName}
      preview={`${organizationName} · ${statusLabel}: ${title}`}
      reason={`You get this email because you subscribed to status updates from ${organizationName}.`}
      unsubscribeUrl={unsubscribeUrl}
    >
      <EmailHeading>{title}</EmailHeading>
      <EmailText>
        <EmailStrong>{statusLabel}</EmailStrong> · {SEVERITY_LABELS[severity]}{" "}
        incident at <EmailStrong>{organizationName}</EmailStrong>
      </EmailText>
      <EmailText>{message}</EmailText>
      {affectedMonitorNames.length > 0 ? (
        <EmailText>
          Affected services: {affectedMonitorNames.join(", ")}
        </EmailText>
      ) : null}
      <EmailAction href={statusPageUrl}>View status page</EmailAction>
    </CustomerLayout>
  );
}

export default StatusIncidentEmail;
