import {
  EmailAction,
  EmailHeading,
  EmailLink,
  EmailStrong,
  EmailText,
} from "../../layout/content";
import type { CustomerBrandProps } from "../../layout/customer-layout";
import { CustomerLayout } from "../../layout/customer-layout";
import { styles } from "../../layout/styles";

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
  /** Empty when they asked for something they cannot open. */
  requests?: ShippedRequest[];
  unsubscribeUrl?: string;
}

const EXAMPLE_REQUESTS: ShippedRequest[] = [
  { title: "Dark mode", url: "https://example.com/feedback/1" },
];

function RequestList({ requests }: { requests: ShippedRequest[] }) {
  const listed = requests.slice(0, MAX_LISTED_REQUESTS);
  const unlistedCount = requests.length - listed.length;
  return (
    <ul className="rf-text" style={styles.list}>
      {listed.map(({ title, url }) => (
        <li key={url ?? title} style={styles.listItem}>
          {url ? <EmailLink href={url}>{title}</EmailLink> : title}
        </li>
      ))}
      {unlistedCount > 0 ? (
        <li style={styles.listItem}>and {unlistedCount} more</li>
      ) : null}
    </ul>
  );
}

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
  const titles = requests.map((request) => request.title).join(", ");
  return (
    <CustomerLayout
      hideBranding={hideBranding}
      organizationLogo={organizationLogo}
      organizationName={organizationName}
      preview={`Shipped: ${titles || releaseTitle}`}
      reason={`You get this email because you asked ${organizationName} for this, voted for it or follow it.`}
      unsubscribeUrl={unsubscribeUrl}
    >
      <EmailHeading>What you asked for shipped</EmailHeading>
      {requests.length > 0 ? <RequestList requests={requests} /> : null}
      <EmailText>
        {requests.length > 1 ? "They are" : "It is"} part of{" "}
        <EmailStrong>
          {releaseTitle}
          {releaseVersion ? ` (${releaseVersion})` : ""}
        </EmailStrong>
        .
      </EmailText>
      {releaseDescription ? <EmailText>{releaseDescription}</EmailText> : null}
      <EmailAction href={releaseUrl}>Read the release</EmailAction>
    </CustomerLayout>
  );
}

export default FeedbackShippedEmail;
