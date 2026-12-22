import { describe, expect, it } from "vitest";
import { aListItem } from "@/features/surveys/__tests__/survey-fixture";
import {
  groupSurveys,
  listSummary,
  progressWords,
  readStatusFilter,
  responsesWords,
  surveyLine,
} from "@/features/surveys/lib/list/survey-groups";

const live = aListItem({
  completedCount: 46,
  id: "live",
  linkEnabled: true,
  questionCount: 5,
  responseCount: 57,
  responsesLast7Days: { count: 13, isCapped: false },
  status: "active",
  triggerType: "feedback_submitted",
});
const draft = aListItem({ id: "draft" });
const closed = aListItem({ id: "closed", status: "closed" });

describe("the list of surveys", () => {
  it("puts what people can answer first and leaves out empty groups", () => {
    expect(
      groupSurveys([closed, draft, live]).map(({ label }) => label)
    ).toEqual(["Live", "Drafts", "Closed"]);
  });

  it("describes a survey on one line", () => {
    expect(surveyLine(live)).toBe("After feedback · 5 questions · link on");
    expect(surveyLine(draft)).toBe("From your code · 1 question");
    expect(responsesWords(live)).toBe("57 responses");
    expect(progressWords(live)).toBe("81% finished · 13 this week");
    expect(responsesWords(draft)).toBe("No responses");
    expect(progressWords(draft)).toBeNull();
  });

  it("says what is live and how much comes in", () => {
    expect(listSummary([live, draft])).toBe(
      "1 survey is live. 13 responses in the last 7 days."
    );
    expect(
      listSummary([
        live,
        aListItem({
          id: "big",
          responsesLast7Days: { count: 1000, isCapped: true },
          status: "active",
        }),
      ])
    ).toBe("2 surveys are live. 1,013+ responses in the last 7 days.");
    expect(listSummary([draft])).toBe("Nothing is live. 1 draft is waiting.");
  });

  it("ignores a filter it does not know", () => {
    expect(readStatusFilter("paused")).toBe("paused");
    expect(readStatusFilter("archived")).toBe("all");
    expect(readStatusFilter(null)).toBe("all");
  });
});
