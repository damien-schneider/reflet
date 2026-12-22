import { Button, Heading, Link, Section, Text } from "react-email";
import { BaseLayout } from "./base-layout";
import { baseStyles } from "./styles";

interface TopFeedbackItem {
  status: string;
  title: string;
  url: string;
  voteCount: number;
}

interface StatusChange {
  from: string;
  title: string;
  to: string;
  url: string;
}

interface WeeklyDigestEmailProps {
  dashboardUrl?: string;
  newFeedbackCount?: number;
  organizationName?: string;
  statusChanges?: StatusChange[];
  topFeedback?: TopFeedbackItem[];
  totalVotes?: number;
  unsubscribeUrl?: string;
}

export function WeeklyDigestEmail({
  organizationName = "Acme",
  newFeedbackCount = 0,
  totalVotes = 0,
  topFeedback = [],
  statusChanges = [],
  dashboardUrl = "https://example.com/dashboard",
  unsubscribeUrl = "https://example.com/unsubscribe",
}: WeeklyDigestEmailProps) {
  return (
    <BaseLayout
      preview={`${organizationName} weekly digest: ${newFeedbackCount} new feedback`}
    >
      <Heading style={baseStyles.heading}>Weekly digest</Heading>
      <Text style={baseStyles.paragraph}>
        Here’s what happened this week at <strong>{organizationName}</strong>.
      </Text>

      <Section style={{ marginBottom: "24px" }}>
        <Text style={baseStyles.paragraph}>
          <strong>{newFeedbackCount}</strong> new feedback &middot;{" "}
          <strong>{totalVotes}</strong> {totalVotes === 1 ? "vote" : "votes"}
        </Text>
      </Section>

      {topFeedback.length > 0 && (
        <Section style={{ marginBottom: "24px" }}>
          <Text style={{ ...baseStyles.paragraph, fontWeight: "bold" }}>
            Top feedback
          </Text>
          {topFeedback.map((item) => (
            <Text key={item.url} style={baseStyles.paragraph}>
              <Link href={item.url} style={baseStyles.link}>
                {item.title}
              </Link>{" "}
              &middot; {item.voteCount}{" "}
              {item.voteCount === 1 ? "vote" : "votes"}
            </Text>
          ))}
        </Section>
      )}

      {statusChanges.length > 0 && (
        <Section style={{ marginBottom: "24px" }}>
          <Text style={{ ...baseStyles.paragraph, fontWeight: "bold" }}>
            Status changes
          </Text>
          {statusChanges.map((change) => (
            <Text
              key={`${change.url} ${change.from} ${change.to}`}
              style={baseStyles.paragraph}
            >
              <Link href={change.url} style={baseStyles.link}>
                {change.title}
              </Link>
              : {change.from} &rarr; {change.to}
            </Text>
          ))}
        </Section>
      )}

      <Section style={baseStyles.buttonWrapper}>
        <Button href={dashboardUrl} style={baseStyles.button}>
          Open dashboard
        </Button>
      </Section>

      <Section style={{ marginTop: "32px", textAlign: "center" as const }}>
        <Text style={baseStyles.disclaimer}>
          You’re receiving this because you’re a member of {organizationName}.
        </Text>
        <Text style={baseStyles.disclaimer}>
          <Link href={unsubscribeUrl} style={baseStyles.footerLink}>
            Manage email notifications
          </Link>
        </Text>
        <Text style={baseStyles.disclaimer}>Reflet · Paris, France</Text>
      </Section>
    </BaseLayout>
  );
}

export default WeeklyDigestEmail;
