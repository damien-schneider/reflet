import { describe, expect, it } from "vitest";
import {
  finishedLine,
  leaseLabel,
  leaseProgress,
} from "@/features/agents/lib/agent-work";

const START = new Date(2026, 2, 12, 14, 0).getTime();
const MINUTE = 60_000;
const END = START + 120 * MINUTE;

describe("a claim", () => {
  it("fills over its two hours and never past them", () => {
    const claim = { claimedAt: START, expiresAt: END };
    expect(leaseProgress(claim, START - MINUTE)).toBe(0);
    expect(leaseProgress(claim, START + 30 * MINUTE)).toBe(0.25);
    expect(leaseProgress(claim, END + MINUTE)).toBe(1);
    expect(leaseProgress({ claimedAt: START, expiresAt: null }, START)).toBe(1);
  });

  it("says when the request is free again", () => {
    expect(leaseLabel(END, START)).toBe(
      "Free again at 4:00 pm if nothing lands"
    );
    expect(leaseLabel(END, END - MINUTE)).toBe(
      "Free again in a minute if nothing lands"
    );
  });
});

it.each([
  [
    { agent: "ci@runner", kind: "shipped", prNumber: 214 },
    "Shipped by ci@runner with pull request #214.",
  ],
  [
    { agent: "ci@runner", kind: "shipped", prNumber: null },
    "Shipped by ci@runner.",
  ],
  [
    { agent: "ci@runner", kind: "closed", prNumber: null },
    "Closed by ci@runner.",
  ],
  [
    { agent: "ci@runner", kind: "expired", prNumber: null },
    "The claim of ci@runner ran out, so it went back in the queue.",
  ],
  [
    { agent: "ci@runner", kind: "released", prNumber: null },
    "The claim of ci@runner was released, so it went back in the queue.",
  ],
] as const)("tells how work ended: %o", (work, line) => {
  expect(finishedLine(work)).toBe(line);
});
