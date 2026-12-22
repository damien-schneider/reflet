import { toPerson } from "@/features/feedback/workspace/request-person";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { personName } from "@/lib/person";

export interface HistoryEvent {
  at: number;
  id: string;
  text: string;
}

type HistoryRequest = Pick<
  RequestDetail,
  | "addedBy"
  | "author"
  | "claim"
  | "createdAt"
  | "decisionAuthor"
  | "decisionUpdatedAt"
  | "lastClaim"
  | "organizationStatus"
  | "release"
  | "stageSince"
  | "triage"
>;

const CLAIM_END = {
  expired: "ran out of time",
  finished: "finished",
  landed: "landed its pull request",
  released: "let it go",
} as const;

const askedEvent = ({
  addedBy,
  author,
  createdAt,
}: HistoryRequest): HistoryEvent => {
  const asker = author.name ?? author.email ?? "a visitor";
  return {
    at: createdAt,
    id: "asked",
    text: addedBy
      ? `${personName(toPerson(addedBy))} added it for ${asker}`
      : `Asked by ${asker}`,
  };
};

const stageEvent = ({
  createdAt,
  organizationStatus,
  stageSince,
}: HistoryRequest): HistoryEvent[] =>
  organizationStatus && stageSince && stageSince > createdAt
    ? [
        {
          at: stageSince,
          id: "stage",
          text: `Moved to ${organizationStatus.name}`,
        },
      ]
    : [];

const decisionEvent = ({
  decisionAuthor,
  decisionUpdatedAt,
}: HistoryRequest): HistoryEvent[] =>
  decisionUpdatedAt
    ? [
        {
          at: decisionUpdatedAt,
          id: "decision",
          text: decisionAuthor
            ? `${personName(toPerson(decisionAuthor))} wrote down the decision`
            : "The decision was written down",
        },
      ]
    : [];

const agentEvents = ({ claim, lastClaim }: HistoryRequest): HistoryEvent[] => [
  ...(claim
    ? [
        {
          at: claim.claimedAt,
          id: "claim",
          text: `${claim.claimedBy} started working on it`,
        },
      ]
    : []),
  ...(lastClaim
    ? [
        {
          at: lastClaim.at,
          id: "last-claim",
          text: `${lastClaim.agent} ${CLAIM_END[lastClaim.how]}`,
        },
      ]
    : []),
];

const releaseEvent = ({ release }: HistoryRequest): HistoryEvent[] =>
  release?.publishedAt
    ? [
        {
          at: release.publishedAt,
          id: "release",
          text: `Shipped in ${release.version ?? release.title}`,
        },
      ]
    : [];

/** What Reflet knows happened to a request, latest first. */
export const historyEvents = (request: HistoryRequest): HistoryEvent[] =>
  [
    askedEvent(request),
    ...stageEvent(request),
    ...decisionEvent(request),
    ...agentEvents(request),
    ...releaseEvent(request),
    ...(request.triage?.status === "completed"
      ? [{ at: request.triage.at, id: "sorted", text: "Reflet sorted it" }]
      : []),
  ].sort((a, b) => b.at - a.at);
