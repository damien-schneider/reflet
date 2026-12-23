import type { Infer, ObjectType } from "convex/values";
import { v } from "convex/values";
import { monitorMethod } from "../../tableFields";

export const CHECK_TIMEOUT_MS = 10_000;

/** What a check needs to know, whether or not the monitor is saved yet. */
export const probeTargetFields = {
  bodyKeyword: v.optional(v.string()),
  expectedStatusCodes: v.optional(v.array(v.number())),
  method: v.optional(monitorMethod),
  url: v.string(),
};

export type ProbeTarget = ObjectType<typeof probeTargetFields>;

export const dueMonitor = v.object({
  ...probeTargetFields,
  _id: v.id("statusMonitors"),
  checkIntervalMinutes: v.optional(v.number()),
});

export type DueMonitor = Infer<typeof dueMonitor>;

export const probeResult = v.object({
  errorMessage: v.optional(v.string()),
  isUp: v.boolean(),
  responseTimeMs: v.number(),
  statusCode: v.optional(v.number()),
});

export type ProbeResult = Infer<typeof probeResult>;

type StatusVerdict = Pick<ProbeResult, "errorMessage" | "isUp">;

export const judgeStatusCode = (
  expectedStatusCodes: number[] | undefined,
  statusCode: number,
  passesByDefault: boolean
): StatusVerdict => {
  if (!expectedStatusCodes) {
    return { isUp: passesByDefault };
  }
  if (expectedStatusCodes.includes(statusCode)) {
    return { isUp: true };
  }
  const expected =
    expectedStatusCodes.length === 1
      ? `${expectedStatusCodes[0]}`
      : `one of ${expectedStatusCodes.join(", ")}`;
  return {
    errorMessage: `Expected status ${expected}, got ${statusCode}`,
    isUp: false,
  };
};

export const probeConfirmingFailure = async (
  probe: (failedProbe?: ProbeResult) => Promise<ProbeResult | null>
): Promise<ProbeResult | null> => {
  const firstProbe = await probe();
  if (!firstProbe || firstProbe.isUp) {
    return firstProbe;
  }
  return await probe(firstProbe);
};
