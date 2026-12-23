import { describe, expect, it } from "vitest";
import { aQuestion } from "@/features/surveys/__tests__/survey-fixture";
import {
  readResponsesAddress,
  responsesQuery,
} from "@/features/surveys/lib/responses/responses-address";

const reason = aQuestion("reason");
const intro = aQuestion("intro", { type: "statement" });
const questions = [intro, reason];

const read = (query: string) =>
  readResponsesAddress(new URLSearchParams(query), questions);

describe("the address of the responses page", () => {
  it("survives being written and read again", () => {
    for (const query of [
      "",
      "?status=abandoned",
      "?status=completed&response=r1",
      "?question=reason&response=r1",
    ]) {
      expect(responsesQuery(read(query))).toBe(query);
    }
  });

  it("falls back to everyone for a question or a status it does not know", () => {
    expect(read("?question=deleted&status=nonsense")).toEqual({
      question: null,
      responseId: null,
      status: "all",
    });
  });

  it("has no answers to show for a statement", () => {
    expect(read("?question=intro").question).toBeNull();
  });
});
