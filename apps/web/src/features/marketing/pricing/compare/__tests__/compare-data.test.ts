import { PLAN_LIMITS } from "@reflet/backend/convex/billing/plan_limits";
import { describe, expect, it } from "vitest";
import {
  COMPARE_DIFFERENCES,
  COMPARE_GROUPS,
} from "@/features/marketing/pricing/compare/compare-data";

const rows = COMPARE_GROUPS.flatMap((group) => group.rows);
const plansOf = (label: string) =>
  rows.find((row) => row.label === label)?.plans;

describe("the plan comparison", () => {
  it("states the limits the backend enforces", () => {
    expect(plansOf("Teammates")).toEqual({
      free: String(PLAN_LIMITS.free.maxMembers),
      pro: "Unlimited",
    });
    expect(plansOf("Requests on your board")).toEqual({
      free: "100",
      pro: "5,000",
    });
    expect(plansOf("Uptime monitors")).toEqual({
      free: String(PLAN_LIMITS.free.maxMonitors),
      pro: String(PLAN_LIMITS.pro.maxMonitors),
    });
    expect(plansOf("Checks every")).toEqual({
      free: "5 minutes",
      pro: "1 minute",
    });
  });

  it("gives the API, the CLI and AI triage to every plan", () => {
    for (const label of [
      "REST API and webhooks",
      "CLI for coding agents",
      "AI triage",
      "Your logo",
    ]) {
      expect(plansOf(label), label).toEqual({ free: true, pro: true });
    }
  });

  it("keeps only the rows that differ in what Pro adds", () => {
    const differences = COMPARE_DIFFERENCES.flatMap((group) => group.rows);
    expect(differences.length).toBeGreaterThan(0);
    for (const { label, plans } of differences) {
      expect(plans.free, label).not.toBe(plans.pro);
    }
    expect(COMPARE_DIFFERENCES.every((group) => group.rows.length > 0)).toBe(
      true
    );
  });

  it("names every row once", () => {
    expect(new Set(rows.map(({ label }) => label)).size).toBe(rows.length);
  });
});
