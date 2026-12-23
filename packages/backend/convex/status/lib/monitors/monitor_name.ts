import { ConvexError } from "convex/values";
import type { Doc } from "../../../_generated/dataModel";
import { MAX_TITLE_LENGTH } from "../../../shared/constants";
import { parseRequiredText } from "../requiredText";

const HOST_PATTERN =
  /^(?:localhost|\d{1,3}(?:\.\d{1,3}){3}|(?:[\w-]+\.)+[a-z][a-z\d-]+)(?:[:/?#]\S*)?$/i;

/** "https://api.acme.com" and "api.acme.com/health", but not "API v2.1". */
const isAddress = (name: string): boolean =>
  name.includes("://") || HOST_PATTERN.test(name);

/** What to change about a name that visitors read, null when it is fine. */
export const publicNameProblem = (name: string): string | null =>
  isAddress(name)
    ? "Visitors read this name. Use one they know, such as Website, instead of the address."
    : null;

export const parseMonitorName = (name: string, isPublic: boolean): string => {
  const parsed = parseRequiredText(name, MAX_TITLE_LENGTH, "Name");
  const problem = isPublic ? publicNameProblem(parsed) : null;
  if (problem) {
    throw new ConvexError(problem);
  }
  return parsed;
};

/** A monitor that is public under its address already may stay so. */
export const monitorNameChange = (
  monitor: Doc<"statusMonitors">,
  {
    isPublic = monitor.isPublic,
    name = monitor.name,
  }: Partial<Doc<"statusMonitors">>
): Pick<Doc<"statusMonitors">, "name"> => {
  const isUnchanged = monitor.isPublic && name === monitor.name;
  return { name: parseMonitorName(name, isPublic && !isUnchanged) };
};
