import { Button, Heading, Link, Section, Text } from "react-email";
import type { CustomerBrandProps } from "./customer-layout";
import { CustomerLayout } from "./customer-layout";
import { baseStyles } from "./styles";

const MAX_LISTED_REQUESTS = 10;

interface ShippedRequest {
  title: string;
  /** Null when only the team can open the request. */
  url: string | null;
}

interface FeedbackShippedEmailProps extends CustomerBrandProps {
  releaseDescription?: string;
  releaseTitle?: string;
  releaseUrl?: string;
  releaseVersion?: string;
  requests?: ShippedRequest[];
  unsubscribeUrl?: string;
}

const EXAMPLE_REQUESTS: ShippedRequest[] = [
  { title: "Dark mode", url: "https://example.com/feedback/1" },
];

export function FeedbackShippedEmail({
  hideBranding,
  organizationLogo,
  organizationName = "Acme",
  releaseDescription,
  releaseTitle = "New release",
  releaseUrl = "https://example.com/changelog",
  releaseVersion,
  requests = EXAMPLE_REQUESTS,
  unsubscribeUrl = "https://example.com/unsubscribe",
}: FeedbackShippedEmailProps) {
  const listed = requests.slice(0, MAX_LISTED_REQUESTS);
  const unlistedCount = requests.length - listed.length;
  return (
    <CustomerLayout
      hideBranding={hideBranding}
      organizationLogo={organizationLogo}
      organizationName={organizationName}
      preview={`Shipped: ${requests.map((request) => request.title).join(", ")}`}
      reason={`You get this email because you asked ${organizationName} for this, voted for it or follow it.`}
      unsubscribeUrl={unsubscribeUrl}
    >
      <Heading style={baseStyles.heading}>What you asked for shipped</Heading>
      <ul style={baseStyles.list}>
        {listed.map(({ title, url }) => (
          <li key={url ?? title} style={baseStyles.listItem}>
            {url ? (
              <Link href={url} style={{ color: "inherit" }}>
                {title}
              </Link>
            ) : (
              title
            )}
          </li>
        ))}
        {unlistedCount > 0 ? (
          <li style={baseStyles.listItem}>and {unlistedCount} more</li>
        ) : null}
      </ul>
      <Text style={baseStyles.paragraph}>
        {requests.length === 1 ? "It is" : "They are"} part of{" "}
        <strong>
          {releaseTitle}
          {releaseVersion ? ` (${releaseVersion})` : ""}
        </strong>
        .
      </Text>
      {releaseDescription ? (
        <Text style={baseStyles.paragraph}>{releaseDescription}</Text>
      ) : null}
      <Section style={baseStyles.buttonWrapper}>
        <Button href={releaseUrl} style={baseStyles.button}>
          Read the release
        </Button>
      </Section>
    </CustomerLayout>
  );
}

export default FeedbackShippedEmail;
