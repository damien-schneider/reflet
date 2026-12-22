import { SurveyRejectedError } from "@reflet/survey-core/client";
import { afterEach, expect, test, vi } from "vitest";
import { Reflet } from "../../client";
import { createRefletSurveyTransport } from "../client-transport";

afterEach(() => {
  vi.unstubAllGlobals();
});

const respondWith = (status: number, error: string) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify({ error }), { status }))
    )
  );

test("passes the API’s refusal on as a reason the respondent can read", async () => {
  respondWith(400, "This survey has ended.");
  const transport = createRefletSurveyTransport(
    new Reflet({ publicKey: "fb_pub_test" })
  );

  const failure = transport.answer({
    questionId: "q1",
    responseId: "r1",
    value: 9,
  });

  await expect(failure).rejects.toBeInstanceOf(SurveyRejectedError);
  await expect(failure).rejects.toThrow("This survey has ended.");
});

test("keeps server faults generic", async () => {
  respondWith(500, "Internal server error");
  const transport = createRefletSurveyTransport(
    new Reflet({ publicKey: "fb_pub_test" })
  );

  await expect(
    transport.complete({ responseId: "r1" })
  ).rejects.not.toBeInstanceOf(SurveyRejectedError);
});
