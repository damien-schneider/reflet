import { Button, Heading, Section, Text } from "react-email";
import type { CustomerBrandProps } from "./customer-layout";
import { CustomerLayout } from "./customer-layout";
import { baseStyles } from "./styles";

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
      <Heading style={baseStyles.heading}>{title}</Heading>
      <Text style={baseStyles.paragraph}>
        <strong>{statusLabel}</strong> · {SEVERITY_LABELS[severity]} incident at{" "}
        <strong>{organizationName}</strong>
      </Text>
      <Text style={baseStyles.paragraph}>{message}</Text>
      {affectedMonitorNames.length > 0 ? (
        <Text style={baseStyles.paragraph}>
          Affected services: {affectedMonitorNames.join(", ")}
        </Text>
      ) : null}
      <Section style={baseStyles.buttonWrapper}>
        <Button href={statusPageUrl} style={baseStyles.button}>
          View status page
        </Button>
      </Section>
    </CustomerLayout>
  );
}

export default StatusIncidentEmail;
