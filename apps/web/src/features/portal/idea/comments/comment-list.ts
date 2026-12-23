import type { Reply } from "@/features/feedback/request/thread/replies";
import { portalPerson } from "@/features/portal/lib/portal-person";
import { personFirstName, personName } from "@/lib/person";

/** The size of a first look at a discussion. */
const FIRST_COMMENTS = 5;

/** Notes of the team stay in the dashboard. The latest word comes first. */
export const publicComments = (replies: readonly Reply[]): Reply[] =>
  replies
    .filter((reply) => !reply.isInternal)
    .toSorted((a, b) => b.createdAt - a.createdAt);

/** Hiding a single comment behind a button would only cost a press. */
export const foldComments = (
  comments: readonly Reply[],
  showsAll: boolean
): { hidden: number; shown: readonly Reply[] } => {
  const hidden = comments.length - FIRST_COMMENTS;
  return showsAll || hidden <= 1
    ? { hidden: 0, shown: comments }
    : { hidden, shown: comments.slice(0, FIRST_COMMENTS) };
};

export const commenterName = (reply: Reply): string => {
  const person = portalPerson(reply.author);
  return personFirstName(person) ?? personName(person);
};

/** Who a comment answers, when it answers another one and not the idea. */
export const answeredPerson = (
  { parentId }: Reply,
  comments: readonly Reply[]
): string | null => {
  const parent = parentId && comments.find(({ _id }) => _id === parentId);
  if (!parent) {
    return null;
  }
  return parent.deletedAt ? "a deleted comment" : commenterName(parent);
};
