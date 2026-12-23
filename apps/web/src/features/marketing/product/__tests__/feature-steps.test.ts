import { readFileSync } from "node:fs";
import path from "node:path";
import { PLAN_LIMITS } from "@reflet/backend/convex/billing/plan_limits";
import { describe, expect, it } from "vitest";
import {
  findSimilarIdea,
  IDEAS,
} from "@/features/marketing/product/demos/collect/ideas";
import {
  queueAfter,
  TERMINAL_LINES,
} from "@/features/marketing/product/demos/fix/agent-run-steps";
import {
  DAY_COUNT,
  dayLabel,
  explainDay,
  FIRST_DAY,
} from "@/features/marketing/product/demos/status/uptime-example";
import {
  askersOf,
  emailedPeople,
} from "@/features/marketing/product/demos/tell/release-example";
import { FEATURE_STEPS } from "@/features/marketing/product/feature-steps";

const REPOSITORY = path.resolve(import.meta.dirname, "../../../../../../..");
const CLI_COMMAND = /npx reflet-cli@latest \S+ \S+/;

describe("the steps of the features page", () => {
  it("keeps the addresses other sites link to", () => {
    const anchors = FEATURE_STEPS.flatMap(({ aliases, id }) => [
      id,
      ...aliases,
    ]);
    expect(anchors).toEqual(
      expect.arrayContaining(["ai", "widget", "github", "realtime", "api"])
    );
    expect(new Set(anchors).size).toBe(anchors.length);
  });

  it("states the monitors and checks of each plan", () => {
    const points = FEATURE_STEPS.find(({ id }) => id === "status")?.points;
    const { free, pro } = PLAN_LIMITS;
    expect(points).toContain(
      `${free.maxMonitors} monitors on Free, ${pro.maxMonitors} on Pro`
    );
    expect(points).toContain(
      `Checks every ${free.minCheckIntervalMinutes} minutes, or every minute on Pro`
    );
  });
});

describe("the examples you can use", () => {
  it("finds the same idea in other words, and nothing when it is new", () => {
    expect(findSimilarIdea("Dark theme for the dashboard", IDEAS)?.id).toBe(
      "dark-mode"
    );
    expect(findSimilarIdea("csv export", IDEAS)?.id).toBe("csv");
    expect(findSimilarIdea("Keyboard shortcuts", IDEAS)).toBeNull();
    expect(findSimilarIdea("for the", IDEAS)).toBeNull();
  });

  it("only shows commands the CLI teaches an agent", () => {
    const prompt = readFileSync(
      path.join(REPOSITORY, "packages/cli/src/agent-prompt.ts"),
      "utf8"
    );
    const commands = TERMINAL_LINES.flatMap(
      ({ text }) => text.match(CLI_COMMAND) ?? []
    );
    expect(commands.length).toBeGreaterThan(0);
    for (const command of commands) {
      expect(prompt).toContain(command);
    }
  });

  it("follows the queue from waiting to shipped", () => {
    expect(queueAfter(0)).toBe("waiting");
    expect(queueAfter(2)).toBe("claimed");
    expect(queueAfter(TERMINAL_LINES.length)).toBe("shipped");
  });

  it("explains a slow day, a day that was down and a quiet day", () => {
    expect(dayLabel(DAY_COUNT - 1)).toBe("Dec 12");
    expect(dayLabel(FIRST_DAY)).toBe("Dec 4");
    expect(explainDay(FIRST_DAY).title).toBe(
      "Public API was slow for 9 minutes"
    );
    expect(explainDay(DAY_COUNT - 1 - 24).title).toBe(
      "File uploads were down for 14 minutes"
    );
    expect(explainDay(0).title).toBe("Nothing went wrong");
  });

  it("emails only the people whose request the release answers", () => {
    expect(emailedPeople(askersOf([]))).toBe(
      "Sofia, Lucas and the people who voted or follow"
    );
    expect(askersOf(["csv"])).toEqual(["Sofia"]);
    expect(emailedPeople(askersOf(["csv", "dark-mode"]))).toContain(
      "nobody who asked"
    );
  });
});
