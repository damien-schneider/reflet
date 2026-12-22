import { Button, Heading, Section, Text } from "react-email";
import type { CustomerBrandProps } from "./customer-layout";
import { CustomerLayout } from "./customer-layout";
import { baseStyles } from "./styles";

interface StatusMaintenanceEmailProps extends CustomerBrandProps {
  affectedMonitorNames?: string[];
  endsAt?: number;
  message?: string;
  startsAt?: number;
  statusPageUrl?: string;
  title?: string;
  unsubscribeUrl?: string;
}

const PREVIEW_STARTS_AT = Date.UTC(2026, 0, 15, 22, 0);
const PREVIEW_DURATION_MS = 2 * 60 * 60 * 1000;

const maintenanceDateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  month: "long",
  timeZone: "Europe/Paris",
  timeZoneName: "short",
  year: "numeric",
});

export function StatusMaintenanceEmail({
  affectedMonitorNames = ["API"],
  endsAt = PREVIEW_STARTS_AT + PREVIEW_DURATION_MS,
  message = "We’re moving our database to faster infrastructure.",
  hideBranding,
  organizationLogo,
  organizationName = "Acme",
  startsAt = PREVIEW_STARTS_AT,
  statusPageUrl = "https://example.com/status",
  title = "Database migration",
  unsubscribeUrl = "https://example.com/unsubscribe",
}: StatusMaintenanceEmailProps) {
  const schedule = `from ${maintenanceDateFormat.format(startsAt)} to ${maintenanceDateFormat.format(endsAt)} (Paris time)`;

  return (
    <CustomerLayout
      hideBranding={hideBranding}
      organizationLogo={organizationLogo}
      organizationName={organizationName}
      preview={`${organizationName} · Scheduled maintenance: ${title}`}
      reason={`You get this email because you subscribed to status updates from ${organizationName}.`}
      unsubscribeUrl={unsubscribeUrl}
    >
      <Heading style={baseStyles.heading}>{title}</Heading>
      <Text style={baseStyles.paragraph}>
        <strong>Scheduled maintenance</strong> at{" "}
        <strong>{organizationName}</strong>, {schedule}.
      </Text>
      {message ? <Text style={baseStyles.paragraph}>{message}</Text> : null}
      <Text style={baseStyles.paragraph}>
        Affected services:{" "}
        {affectedMonitorNames.length > 0
          ? affectedMonitorNames.join(", ")
          : "all services"}
      </Text>
      <Section style={baseStyles.buttonWrapper}>
        <Button href={statusPageUrl} style={baseStyles.button}>
          View status page
        </Button>
      </Section>
    </CustomerLayout>
  );
}

export default StatusMaintenanceEmail;
