import { describe, expect, it } from "vitest";
import {
  replyFacts,
  troubleWords,
  whoReplies,
} from "@/features/portal/support/support-words";

const HOUR = 3_600_000;

describe("what a customer reads before writing", () => {
  it("names only people who chose to be shown", () => {
    const [maya, sam] = [{ name: "Maya Chen" }, { name: "Sam Ortiz" }];
    expect(whoReplies({ members: [] }, "Acme")).toBe(
      "The team of Acme replies"
    );
    expect(whoReplies({ members: [maya] as never }, "Acme")).toBe(
      "Maya Chen replies"
    );
    expect(whoReplies({ members: [maya, sam] as never }, "Acme")).toBe(
      "Maya Chen and Sam Ortiz reply"
    );
  });

  it("promises no reply time it has not measured", () => {
    expect(replyFacts(null)).toEqual([]);
    expect(replyFacts({ hoursText: "Monday to Friday" })).toEqual([
      "Monday to Friday",
    ]);
    expect(replyFacts({ medianFirstReplyMs: 2 * HOUR })).toHaveLength(1);
  });

  it("mentions trouble only while there is some", () => {
    expect(troubleWords("major_outage")).toBe("Something is down right now");
    expect(troubleWords("operational")).toBeUndefined();
    expect(troubleWords("no_monitors")).toBeUndefined();
  });
});
