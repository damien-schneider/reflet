import { describe, expect, it } from "vitest";
import {
  audienceReason,
  percent,
  ruleSentences,
  suggestionText,
} from "@/features/feedback/request/history/sorting-text";
import { toId } from "@/lib/convex-helpers";

const REPORTS = toId("tags", "reports");

describe("how a request was sorted", () => {
  it("says why it waits, without the words of the log", () => {
    expect(
      audienceReason(
        "Held pending for publication review; JEV suggests rejection"
      )
    ).toBe("It waits for approval, because it reads like spam or a test.");
    expect(
      audienceReason(
        "Left pending; the team replied to it, and those replies would go public with it"
      )
    ).toBe(
      "It waits for approval, because your team replied to it and replies go public with their request."
    );
    expect(audienceReason("Something new")).toBeNull();
    expect(audienceReason(undefined)).toBeNull();
  });

  it("says how sure it was of a tag and what a person did with it since", () => {
    const suggestion = {
      name: "Reports",
      outcome: "applied" as const,
      probability: 0.824,
      tagId: REPORTS,
    };
    expect(suggestionText(suggestion, { currentSuggestions: [] })).toBe(
      "82%, added"
    );
    expect(
      suggestionText(suggestion, {
        currentSuggestions: [
          { ...suggestion, currentOutcome: "Refused by a teammate" },
        ],
      })
    ).toBe("82%, added, now taken off by a person");
  });

  it("explains its rules in percent", () => {
    expect(percent(0.5)).toBe("50%");
    expect(
      ruleSentences({
        thresholds: { clarification: 0.6, junk: 0.5, maxTags: 3, tag: 0.7 },
      })
    ).toEqual([
      "Adds a tag from 70%, up to 3 tags.",
      "Says “ask for more” from 60%.",
      "Holds it for approval from 50% spam.",
    ]);
  });
});
