import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import type { MessageTone } from "@/components/message/message-head";
import { toPerson } from "@/features/feedback/workspace/request-person";
import type { Person } from "@/lib/person";
import { personFirstName, personName } from "@/lib/person";

export type Reply = FunctionReturnType<
  typeof api.feedback.comments.list
>[number];

/** A key has no person behind it, only the name somebody gave it. */
export const replyAuthor = ({ author, kind }: Reply): Person =>
  kind === "cli" && !author?.name ? { name: "API" } : toPerson(author ?? {});

export const replyTone = ({ isInternal, isTeam }: Reply): MessageTone => {
  if (isInternal) {
    return "note";
  }
  return isTeam ? "team" : "customer";
};

export const replyAffiliation = (
  { author, isOfficial, isTeam, kind }: Reply,
  workspaceName: string
): string | undefined => {
  if (isTeam || isOfficial) {
    return `${workspaceName} team`;
  }
  return kind === "cli" ? "Agent" : (author?.company ?? undefined);
};

export const isEdited = ({ createdAt, updatedAt }: Reply): boolean =>
  updatedAt > createdAt;

/** Who a reply answers, when it answers another reply and not the request. */
export const answeredName = (
  { parentId }: Reply,
  replies: readonly Reply[]
): string | null => {
  const parent = parentId && replies.find(({ _id }) => _id === parentId);
  if (!parent) {
    return null;
  }
  if (parent.deletedAt) {
    return "a deleted reply";
  }
  const person = replyAuthor(parent);
  return personFirstName(person) ?? personName(person);
};

/** How many replies there are to this one, at any depth. */
export const countAnswers = (
  id: Reply["_id"],
  replies: readonly Reply[]
): number =>
  replies
    .filter(({ parentId }) => parentId === id)
    .reduce(
      (total, answer) => total + 1 + countAnswers(answer._id, replies),
      0
    );

const FIRST_REPLIES = 3;

/** Hiding a single reply behind a button would only cost a press. */
export const foldReplies = (
  replies: readonly Reply[],
  showsAll: boolean
): { hidden: number; shown: readonly Reply[] } => {
  const hidden = replies.length - FIRST_REPLIES;
  return showsAll || hidden <= 1
    ? { hidden: 0, shown: replies }
    : { hidden, shown: replies.slice(0, FIRST_REPLIES) };
};
