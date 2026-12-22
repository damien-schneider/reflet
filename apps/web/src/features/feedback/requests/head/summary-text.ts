import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

export type Summary = FunctionReturnType<typeof api.feedback.requests.summary>;

const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;

/** "37 open requests from 139 people. 3 wait for a first answer." */
export const summaryText = ({
  isPartial,
  open,
  people,
  waiting,
}: Summary): string => {
  if (open === 0) {
    return "No open requests right now.";
  }
  const more = isPartial ? "More than " : "";
  const asked = `${more}${plural(open, "open request", "open requests")} from ${plural(people, "person", "people")}.`;
  if (waiting === 0) {
    return `${asked} Everyone has a first answer.`;
  }
  return `${asked} ${waiting} ${waiting === 1 ? "waits" : "wait"} for a first answer.`;
};
