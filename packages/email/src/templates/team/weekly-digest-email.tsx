import { BaseLayout } from "../../layout/base-layout";
import {
  EmailAction,
  EmailHeading,
  EmailLink,
  EmailStrong,
  EmailSubheading,
  EmailText,
} from "../../layout/content";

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

const votes = (count: number) => (count === 1 ? "vote" : "votes");
const newRequests = (count: number) =>
  count === 1 ? "new request" : "new requests";

function TopFeedback({ items }: { items: TopFeedbackItem[] }) {
  if (items.length === 0) {
    return null;
  }
  return (
    <>
      <EmailSubheading>Most wanted</EmailSubheading>
      {items.map((item) => (
        <EmailText key={item.url}>
          <EmailLink href={item.url}>{item.title}</EmailLink> · {item.voteCount}{" "}
          {votes(item.voteCount)}
        </EmailText>
      ))}
    </>
  );
}

function StatusChanges({ changes }: { changes: StatusChange[] }) {
  if (changes.length === 0) {
    return null;
  }
  return (
    <>
      <EmailSubheading>What moved</EmailSubheading>
      {changes.map((change) => (
        <EmailText key={`${change.url} ${change.from} ${change.to}`}>
          <EmailLink href={change.url}>{change.title}</EmailLink>: {change.from}{" "}
          → {change.to}
        </EmailText>
      ))}
    </>
  );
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
      manageUrl={unsubscribeUrl}
      preview={`Your week at ${organizationName}: ${newFeedbackCount} ${newRequests(newFeedbackCount)}`}
      reason={`You’re receiving this because you’re a member of ${organizationName}.`}
    >
      <EmailHeading>Your week at {organizationName}</EmailHeading>
      <EmailText>
        <EmailStrong>{newFeedbackCount}</EmailStrong>{" "}
        {newRequests(newFeedbackCount)} ·{" "}
        <EmailStrong>{totalVotes}</EmailStrong> {votes(totalVotes)}
      </EmailText>
      <TopFeedback items={topFeedback} />
      <StatusChanges changes={statusChanges} />
      <EmailAction href={dashboardUrl}>Open dashboard</EmailAction>
    </BaseLayout>
  );
}

export default WeeklyDigestEmail;
