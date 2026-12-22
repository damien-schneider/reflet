import type {
  SendingDomain,
  SendingDomainRecord,
} from "@/features/support-email/lib/support-email-types";

/** How a line of status looks. The words always say it too. */
export type StatusTone = "done" | "problem" | "waiting";

export interface StatusFact {
  text: string;
  tone: StatusTone;
}

type RecordName = Pick<SendingDomainRecord, "name" | "status" | "type">;

const RECORD_STATUS: Record<string, StatusFact> = {
  failed: { text: "Does not match", tone: "problem" },
  temporary_failure: { text: "Could not check", tone: "waiting" },
  verified: { text: "Found", tone: "done" },
};

const NOT_FOUND: StatusFact = { text: "Not found yet", tone: "waiting" };

export const recordStatus = ({
  status,
}: Pick<SendingDomainRecord, "status">): StatusFact =>
  RECORD_STATUS[status] ?? NOT_FOUND;

const isMissing = (record: Pick<SendingDomainRecord, "status">): boolean =>
  record.status !== "verified";

const nameRecord = ({ name, type }: RecordName): string => `${type} ${name}`;

/** Names what is still missing, because that is where a DNS setup stalls. */
export const recordsProgress = (records: readonly RecordName[]): string => {
  const missing = records.filter(isMissing);
  const [first, ...others] = missing;
  if (!first) {
    return `All ${records.length} records are in place.`;
  }
  if (missing.length === records.length) {
    return "None of the records are there yet.";
  }
  const found = `${records.length - missing.length} of ${records.length} records found.`;
  return others.length === 0
    ? `${found} Still missing: ${nameRecord(first)}.`
    : `${found} Still missing: ${missing.map(nameRecord).join(", ")}.`;
};

const FAILURES: Partial<Record<SendingDomain["status"], string>> = {
  failed: "The records could not be verified.",
  partially_failed: "Some records do not match.",
  temporary_failure: "The last check did not go through.",
};

/** One sentence on where the domain stands. */
export const domainStatus = ({
  records,
  status,
}: Pick<SendingDomain, "records" | "status">): StatusFact => {
  if (status === "verified") {
    return { text: "Your domain is verified.", tone: "done" };
  }
  if (records.length === 0) {
    return { text: "Preparing the records for your domain…", tone: "waiting" };
  }
  const failure = FAILURES[status];
  const progress = recordsProgress(records);
  return failure
    ? { text: `${failure} ${progress}`, tone: "problem" }
    : { text: progress, tone: "waiting" };
};
