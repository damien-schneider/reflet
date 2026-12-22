import { endOfDay } from "date-fns";
import { describe, expect, it } from "vitest";
import { showingSentence } from "@/features/surveys/lib/settings/audience-sentence";
import type { SettingsDraft } from "@/features/surveys/lib/settings/settings-draft";

const draft: SettingsDraft = {
  delaySeconds: "5",
  description: "",
  endsAt: null,
  eventName: "",
  frequency: "once",
  maxResponses: "",
  pageUrl: "",
  position: "bottom_right",
  recontactDays: "30",
  sampleRate: "100",
  startsAt: null,
  title: "Checkout",
  triggerType: "page_visit",
};

const sentence = (changes: Partial<SettingsDraft>) =>
  showingSentence({ ...draft, ...changes });

describe("showingSentence", () => {
  it("reads the simplest survey as two short sentences", () => {
    expect(sentence({})).toBe(
      "Shows as soon as someone opens any page. Each person sees it once."
    );
  });

  it("names the pages, the share of people, the limit and the dates", () => {
    expect(
      sentence({
        endsAt: endOfDay(new Date(2027, 0, 20)).getTime(),
        maxResponses: "1200",
        pageUrl: "/pricing, /checkout/*",
        sampleRate: "25",
        startsAt: new Date(2027, 0, 5).getTime(),
        triggerType: "time_delay",
      })
    ).toBe(
      "Shows after 5 seconds on /pricing or /checkout/*. 25% of people see it, once each. It runs from Jan 5, 2027 to Jan 20, 2027. It closes after 1,200 finished responses."
    );
  });

  it("says how often it comes back", () => {
    expect(
      sentence({ frequency: "until_completed", recontactDays: "1" })
    ).toContain("Each person sees it again every day until they finish it.");
    expect(sentence({ frequency: "recurring", sampleRate: "10" })).toContain(
      "10% of people see it, again every 30 days, even after they answered."
    );
  });

  it("leaves the pages out when code opens it", () => {
    expect(sentence({ pageUrl: "/pricing", triggerType: "manual" })).toBe(
      "Shows when your code opens it. Each person sees it once."
    );
  });

  it("stays a sentence while a field is empty or wrong", () => {
    expect(sentence({ triggerType: "event" })).toContain(
      "Shows when your app sends an event."
    );
    expect(sentence({ delaySeconds: "", triggerType: "time_delay" })).toContain(
      "Shows after a while on any page."
    );
    expect(
      sentence({ frequency: "recurring", maxResponses: "0", recontactDays: "" })
    ).toContain("Each person sees it again after a wait, even after");
  });
});
