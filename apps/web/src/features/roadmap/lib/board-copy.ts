import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import type { BoardRequest, BoardStage } from "@/features/roadmap/lib/board";
import { nearDayLabel } from "@/lib/moment-label";

export type RoadmapSummary = NonNullable<
  FunctionReturnType<typeof api.roadmap.summary.get>
>;

type RequestReach = NonNullable<
  FunctionReturnType<typeof api.notifications.reach.forRequest>
>;

const countOf = (count: number, noun: string): string =>
  `${count.toLocaleString("en")} ${noun}${count === 1 ? "" : "s"}`;

function nextRelease({ next }: RoadmapSummary): string | null {
  if (!next) {
    return null;
  }
  const date = nearDayLabel(next.scheduledPublishAt);
  const release = next.version ?? next.title;
  return next.requestTitle
    ? `“${next.requestTitle}” ships with ${release} on ${date}`
    : `${release} goes out on ${date}`;
}

function undecided({ awaitingDecision }: RoadmapSummary): string | null {
  return awaitingDecision === 0
    ? null
    : `${countOf(awaitingDecision, "request")} still ${
        awaitingDecision === 1 ? "waits" : "wait"
      } for a decision`;
}

/** The sentence under the title: how much, what ships next, what waits. */
export function roadmapSentence(summary: RoadmapSummary): string {
  const { isPartial, onBoard } = summary;
  if (onBoard === 0) {
    return "Nothing on the board yet. Add the first thing you want to build.";
  }
  const news = [nextRelease(summary), undecided(summary)].filter(
    (part) => part !== null
  );
  const count = `${isPartial ? "More than " : ""}${countOf(onBoard, "request")} on the board.`;
  return news.length > 0 ? `${count} ${news.join(", and ")}.` : count;
}

export const publicShare = ({
  isPartial,
  onBoard,
  publicCount,
}: RoadmapSummary): string =>
  isPartial
    ? `more than ${publicCount.toLocaleString("en")} requests shown`
    : `${publicCount.toLocaleString("en")} of ${countOf(onBoard, "request")} shown`;

/** "Sofia gets a notification", for the drop slot and the stage menu. */
export function moveAudience(reach: RequestReach | null | undefined): string {
  if (!reach) {
    return "";
  }
  const { name, whyNoStageNotification } = reach.author;
  return whyNoStageNotification
    ? "Nobody gets a notification"
    : `${name ?? "The author"} gets a notification`;
}

const isFinished = ({ semanticStatus }: BoardStage): boolean =>
  semanticStatus === "completed" || semanticStatus === "closed";

/** What else happens when the card lands in this stage. */
export function moveEffect(
  request: Pick<BoardRequest, "githubIssueId">,
  stage: BoardStage
): string {
  if (request.githubIssueId && isFinished(stage)) {
    return "Closes the linked GitHub issue";
  }
  return stage.semanticStatus === "completed" ? "Counts as shipped" : "";
}

/** The toast after a move. Names who hears, or says nothing about it. */
export function moveMessage(
  stage: Pick<BoardStage, "name">,
  notifies: { name: string | null } | null
): string {
  const moved = `Moved to ${stage.name}.`;
  return notifies
    ? `${moved} ${notifies.name ?? "The author"} gets a notification.`
    : moved;
}

/** "1–4 of 9 stages", or "3 of 9" when one lane fills the screen. */
export function rangeText({
  count,
  first,
  last,
}: {
  count: number;
  first: number;
  last: number;
}): string {
  if (first < 0) {
    return `${count} stages`;
  }
  const range = first === last ? first + 1 : `${first + 1}–${last + 1}`;
  return `${range} of ${count} stages`;
}

const PROTOCOL = /^https?:\/\/(www\.)?/;

/** "reflet.app/acme/roadmap", without what every address starts with. */
export const addressOf = (url: string): string => url.replace(PROTOCOL, "");
