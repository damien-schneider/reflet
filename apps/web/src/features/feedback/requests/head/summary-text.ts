import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { countOf } from "@/lib/count-words";

export type Summary = FunctionReturnType<typeof api.feedback.requests.summary>;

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
  const asked = `${more}${countOf(open, "open request", "open requests")} from ${countOf(people, "person", "people")}.`;
  if (waiting === 0) {
    return `${asked} Everyone has a first answer.`;
  }
  return `${asked} ${countOf(waiting, "waits", "wait")} for a first answer.`;
};
